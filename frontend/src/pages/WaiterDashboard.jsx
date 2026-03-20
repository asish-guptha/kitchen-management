import React, { useState, useEffect } from 'react';
import axios from 'axios';
import CustomAlert from '../components/CustomAlert';

const WaiterDashboard = () => {
  const [activeView, setActiveView] = useState('floor');
  const [tables, setTables] = useState([]);
  const [orders, setOrders] = useState([]);
  const [settings, setSettings] = useState(null);
  const [menuItems, setMenuItems] = useState([]);
  const [dbCategories, setDbCategories] = useState([]);

  const [selectedTable, setSelectedTable] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const [posSearch, setPosSearch] = useState('');
  const [posCart, setPosCart] = useState([]);
  const [posCategory, setPosCategory] = useState('All');
  const [isProcessing, setIsProcessing] = useState(false);
  
  // 🚀 NEW: Customer Details for Takeaway
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');

  const [readyItems, setReadyItems] = useState([]);
  const [selectedFloor, setSelectedFloor] = useState('All');
  
  // 🚀 NEW: Custom Alert State
  const [alert, setAlert] = useState({ isOpen: false, title: '', message: '', type: 'info' });

  const fetchWaiterData = async () => {
    try {
      const [tablesRes, ordersRes, settingsRes, menuRes, catsRes, itemsRes] = await Promise.all([
        axios.get('http://127.0.0.1:8000/api/tables/'),
        axios.get('http://127.0.0.1:8000/api/orders/'),
        axios.get('http://127.0.0.1:8000/api/settings/'),
        axios.get('http://127.0.0.1:8000/api/menu/'),
        axios.get('http://127.0.0.1:8000/api/categories/'),
        axios.get('http://127.0.0.1:8000/api/order-items/')
      ]);

      const processedTables = tablesRes.data.map(t => ({ ...t, floor: t.floor || 'Main Floor' }));
      setTables(processedTables);
      setOrders(ordersRes.data);
      setMenuItems(menuRes.data.filter(item => item.is_available));
      setDbCategories(catsRes.data);
      if (settingsRes.data.length > 0) setSettings(settingsRes.data[0]);

      const activeOrders = ordersRes.data.filter(o => o.status === 'ACTIVE' || o.status === 'BILLED');
      const activeOrderIds = activeOrders.map(o => o.id);
      setReadyItems(itemsRes.data.filter(item => item.status === 'READY' && activeOrderIds.includes(item.order)));

      if (selectedTable) {
        const updatedTable = processedTables.find(t => t.id === selectedTable.id);
        if (updatedTable) setSelectedTable(updatedTable);
      }
      setIsLoading(false);
    } catch (error) {
      console.error("Error fetching waiter data:", error);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchWaiterData();
    const interval = setInterval(fetchWaiterData, 5000);
    return () => clearInterval(interval);
  }, []);

  const resolveHelp = async (tableId) => {
    try {
      await axios.patch(`http://127.0.0.1:8000/api/tables/${tableId}/`, { needs_help: false });
      fetchWaiterData();
    } catch (error) { setAlert({ isOpen: true, title: 'Error', message: 'Could not update table.', type: 'error' }); }
  };

  const checkoutTable = async (tableOrders, paymentMethod) => {
    try {
      // 🚀 FIXED: Now uses the actual payment method chosen!
      const updatePromises = tableOrders.map(order => axios.patch(`http://127.0.0.1:8000/api/orders/${order.id}/`, { status: 'COMPLETED', payment_method: paymentMethod }));
      await Promise.all(updatePromises);
      setSelectedTable(null);
      fetchWaiterData();
      setAlert({ isOpen: true, title: 'Table Cleared!', message: `Marked as paid via ${paymentMethod}.`, type: 'success' });
    } catch (error) { setAlert({ isOpen: true, title: 'Error', message: 'Failed to checkout table.', type: 'error' }); }
  };

  const cancelFakeOrder = async (tableOrders) => {
    if (!window.confirm("🚨 Are you sure? This will permanently delete this entire tab! Use this ONLY for fake/prank orders.")) return;
    try {
      const deletePromises = tableOrders.map(order => axios.delete(`http://127.0.0.1:8000/api/orders/${order.id}/`));
      await Promise.all(deletePromises);
      setSelectedTable(null);
      fetchWaiterData();
      setAlert({ isOpen: true, title: 'Deleted', message: 'Fake order destroyed!', type: 'success' });
    } catch (error) { setAlert({ isOpen: true, title: 'Error', message: 'Failed to delete fake order.', type: 'error' }); }
  };

  // 🚀 NEW: Delete a single item from a running tab!
  const deleteSingleItem = async (itemId) => {
    if (!window.confirm("🗑️ Remove this specific item from the tab?")) return;
    try {
      await axios.delete(`http://127.0.0.1:8000/api/order-items/${itemId}/`);
      fetchWaiterData();
      setAlert({ isOpen: true, title: 'Removed', message: 'Item deleted from order.', type: 'success' });
    } catch (error) { setAlert({ isOpen: true, title: 'Error', message: 'Could not remove item.', type: 'error' }); }
  };

  const handlePosQuantity = (item, delta) => {
    setPosCart(prev => {
      const existing = prev.find(i => i.id === item.id);
      if (!existing && delta > 0) return [...prev, { ...item, quantity: 1 }];
      if (existing) {
        const newQty = existing.quantity + delta;
        if (newQty <= 0) return prev.filter(i => i.id !== item.id);
        return prev.map(i => i.id === item.id ? { ...i, quantity: newQty } : i);
      }
      return prev;
    });
  };

  const posSubtotal = posCart.reduce((sum, item) => sum + (parseFloat(item.price) * item.quantity), 0);
  const taxRate = settings ? parseFloat(settings.tax_percentage) : 5.0;
  const posTax = posSubtotal * (taxRate / 100);
  const posGrandTotal = posSubtotal + posTax;

  const handleTakeawayCheckout = async (paymentMethod) => {
    if (posCart.length === 0) return;
    if (!customerName) {
      setAlert({ isOpen: true, title: 'Missing Info', message: 'Please enter a customer name for the takeaway order.', type: 'warning' });
      return;
    }

    setIsProcessing(true);
    try {
      // 🚀 FIXED: Status is now 'ACTIVE' so the Kitchen Display picks it up!
      const orderRes = await axios.post('http://127.0.0.1:8000/api/orders/', { 
        order_type: 'TAKEAWAY', 
        subtotal: posSubtotal, 
        status: 'ACTIVE', 
        payment_method: paymentMethod,
        customer_name: customerName,
        customer_phone: customerPhone
      });
      const updatePromises = posCart.map(item => axios.post('http://127.0.0.1:8000/api/order-items/', { order: orderRes.data.id, menu_item: item.id, quantity: item.quantity, status: 'RECEIVED' }));
      await Promise.all(updatePromises);
      setPosCart([]);
      setCustomerName('');
      setCustomerPhone('');
      fetchWaiterData();
      setAlert({ isOpen: true, title: 'Sent to Kitchen!', message: `Order #${orderRes.data.id} is cooking! Customer can pay at the Cashier.`, type: 'success' });
    } catch (error) { setAlert({ isOpen: true, title: 'Error', message: 'Checkout Failed.', type: 'error' }); }
    finally { setIsProcessing(false); }
  };

  const markAsServed = async (itemId) => {
    try {
      setReadyItems(readyItems.filter(item => item.id !== itemId));
      await axios.patch(`http://127.0.0.1:8000/api/order-items/${itemId}/`, { status: 'SERVED' });
    } catch (error) {
      setAlert({ isOpen: true, title: 'Error', message: 'Could not update item.', type: 'error' });
      fetchWaiterData();
    }
  };

  const getTableOrders = (tableId) => orders.filter(o => o.table === tableId && (o.status === 'ACTIVE' || o.status === 'BILLED'));

  const getTableStatus = (table) => {
    if (table.needs_help) return 'HELP';
    const tOrders = getTableOrders(table.id);
    if (tOrders.some(o => o.status === 'BILLED')) return 'BILLED';
    const tOrderItems = tOrders.flatMap(order => order.items || []);
    if (tOrderItems.some(item => item.status === 'READY')) return 'FOOD_READY';
    if (tOrders.length > 0) return 'OCCUPIED';
    return 'EMPTY';
  };

  const renderTableCard = (table) => {
    const status = getTableStatus(table);
    const tOrders = getTableOrders(table.id);
    const totalAmount = tOrders.reduce((sum, o) => sum + parseFloat(o.subtotal), 0);

    let bgClass = 'bg-white border-gray-200 text-gray-400'; let badge = null;
    if (status === 'HELP') { bgClass = 'bg-red-500 border-red-600 animate-pulse text-white shadow-lg shadow-red-500/50'; badge = '🛎️ WANTS HELP'; }
    else if (status === 'BILLED') { bgClass = 'bg-yellow-400 border-yellow-500 text-gray-900 shadow-lg shadow-yellow-400/50'; badge = '🧾 BILL REQUESTED'; }
    else if (status === 'FOOD_READY') { bgClass = 'bg-green-500 border-green-600 animate-pulse text-white shadow-lg shadow-green-500/50'; badge = '🏃‍♂️ FOOD UP!'; }
    else if (status === 'OCCUPIED') { bgClass = 'bg-blue-600 border-blue-700 text-white shadow-md'; badge = '🍽️ EATING'; }

    return (
      <div key={table.id} onClick={() => setSelectedTable(table)} className={`relative p-6 rounded-2xl border-2 cursor-pointer transition-transform active:scale-95 flex flex-col items-center justify-center min-h-[160px] ${bgClass}`}>
        {badge && <div className="absolute top-3 bg-black/20 px-3 py-1 rounded-full text-xs font-black tracking-wider uppercase">{badge}</div>}
        <span className="text-5xl font-black mb-2">{table.table_number}</span>
        {totalAmount > 0 && <span className="font-bold text-lg">₹{totalAmount.toFixed(2)}</span>}
      </div>
    );
  };

  const activeCategoryIds = [...new Set(menuItems.map(i => i.category))];
  const activePosCategories = dbCategories.filter(c => activeCategoryIds.includes(c.id));
  const filteredPosMenu = menuItems
    .filter(item => posCategory === 'All' || item.category === posCategory)
    .filter(item => item.name.toLowerCase().includes(posSearch.toLowerCase()));
  
  const uniqueFloors = [...new Set(tables.map(t => t.floor))].sort();

  // 🚀 FIXED: Cross-Floor contamination fix!
  const filteredReadyItems = readyItems.filter(item => {
    if (selectedFloor === 'All') return true;
    const relatedOrder = orders.find(o => o.id === item.order);
    const relatedTable = relatedOrder ? tables.find(t => t.id === relatedOrder.table) : null;
    if (!relatedTable) return true; // Always show takeaway items everywhere
    return relatedTable.floor === selectedFloor;
  });

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] bg-gray-100 font-sans">
      <div className="bg-white shadow-sm px-6 py-4 flex flex-col md:flex-row justify-between items-center gap-4 z-10 shrink-0">
        <h1 className="text-2xl font-black text-gray-800 flex items-center gap-2">{activeView === 'floor' ? '🏃‍♂️ Floor Plan' : '🛍️ Quick Order POS'}</h1>
        <div className="flex bg-gray-100 p-1 rounded-xl border border-gray-200 w-full md:w-auto overflow-x-auto">
          <button onClick={() => setActiveView('floor')} className={`flex-1 md:flex-none px-6 py-2 rounded-lg font-bold transition ${activeView === 'floor' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-800'}`}>Tables</button>
          <button onClick={() => setActiveView('pos')} className={`flex-1 md:flex-none px-6 py-2 rounded-lg font-bold transition ${activeView === 'pos' ? 'bg-gray-900 text-white shadow-sm' : 'text-gray-500 hover:text-gray-800'}`}>Takeaway</button>
        </div>
      </div>

      {activeView === 'floor' && (
        <div className="flex flex-1 overflow-hidden flex-col">

          {/* 🛎️ FOOD PICKUP ALERT STATION */}
          {filteredReadyItems.length > 0 && (
            <div className="bg-green-100 border-b-4 border-green-500 p-4 shadow-md flex items-center gap-4 overflow-x-auto shrink-0 z-20">
              <div className="font-black text-green-800 whitespace-nowrap flex items-center gap-2">
                <span className="text-2xl animate-bounce">🏃‍♂️</span> FOOD READY:
              </div>
              {filteredReadyItems.map(item => {
                const relatedOrder = orders.find(o => o.id === item.order);
                const relatedTable = relatedOrder ? tables.find(t => t.id === relatedOrder.table) : null;
                
                // 🚀 FIXED: Identify Takeaways and pull the Customer Name!
                const isTakeaway = !relatedTable;
                const customerName = relatedOrder?.customer_name ? ` (${relatedOrder.customer_name})` : '';
                const displayLocation = isTakeaway ? `TAKEAWAY${customerName}` : `TABLE ${relatedTable.table_number}`;
                
                // 🚀 FIXED: Check if the order is already paid or pending
                const isPaid = relatedOrder?.payment_method !== 'PENDING' && relatedOrder?.payment_method;

                return (
                  <div key={item.id} className="bg-white px-4 py-2 rounded-lg shadow-sm border border-green-200 flex items-center gap-3 shrink-0">
                    <div>
                      <span className={`text-xs font-black text-white px-2 py-1 rounded mr-2 ${isTakeaway ? 'bg-purple-600' : 'bg-blue-600'}`}>
                        {displayLocation}
                      </span>
                      <span className="font-bold text-gray-800">{item.menu_item_name} <span className="text-green-600">(x{item.quantity})</span></span>
                      
                      {/* 🚀 FIXED: Payment Status Badges for Takeaways! */}
                      {isTakeaway && (
                        isPaid 
                          ? <span className="ml-3 text-[10px] font-black tracking-wider bg-green-100 text-green-700 px-2 py-1 rounded border border-green-200">✅ PAID</span>
                          : <span className="ml-3 text-[10px] font-black tracking-wider bg-red-100 text-red-700 px-2 py-1 rounded border border-red-200 animate-pulse">⚠️ COLLECT MONEY</span>
                      )}
                    </div>
                    <button onClick={() => markAsServed(item.id)} className="bg-green-500 hover:bg-green-600 text-white p-2 rounded-md font-bold transition active:scale-95">
                      Picked Up ✔️
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <div className="bg-white border-b border-gray-200 px-6 py-3 flex gap-2 overflow-x-auto scrollbar-hide shrink-0 shadow-sm">
            <button onClick={() => setSelectedFloor('All')} className={`whitespace-nowrap px-5 py-2 rounded-lg text-sm font-black transition ${selectedFloor === 'All' ? 'bg-gray-900 text-white shadow-md' : 'bg-gray-100 text-gray-600 hover:bg-gray-200 border border-gray-200'}`}>All Floors</button>
            {uniqueFloors.map(floor => (
              <button key={floor} onClick={() => setSelectedFloor(floor)} className={`whitespace-nowrap px-5 py-2 rounded-lg text-sm font-black transition ${selectedFloor === floor ? 'bg-gray-900 text-white shadow-md' : 'bg-gray-100 text-gray-600 hover:bg-gray-200 border border-gray-200'}`}>{floor}</button>
            ))}
          </div>

          <div className="flex flex-1 overflow-hidden relative">
            <div className={`flex-1 p-6 overflow-y-auto transition-all ${selectedTable ? 'hidden md:block md:w-2/3' : 'w-full'}`}>
              {isLoading ? (
                <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {[...Array(8)].map((_, i) => (
                    <div key={i} className="animate-pulse bg-white border-2 border-gray-100 p-6 rounded-2xl min-h-[160px] flex flex-col items-center justify-center">
                      <div className="w-16 h-16 bg-gray-200 rounded-lg mb-4"></div><div className="h-6 bg-gray-100 rounded-full w-2/3"></div>
                    </div>
                  ))}
                </div>
              ) : (
                selectedFloor === 'All' ? (
                  uniqueFloors.map(floor => {
                    const floorTables = tables.filter(t => t.floor === floor);
                    if (floorTables.length === 0) return null;
                    return (
                      <div key={floor} className="mb-10">
                        <h3 className="text-xl font-black text-gray-400 mb-4 uppercase tracking-widest border-b-2 border-gray-200 pb-2 flex items-center gap-2"><span>📍</span> {floor}</h3>
                        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">{floorTables.map(renderTableCard)}</div>
                      </div>
                    );
                  })
                ) : (
                  <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">{tables.filter(t => t.floor === selectedFloor).map(renderTableCard)}</div>
                )
              )}
            </div>

            {selectedTable && (
              <div className="absolute inset-0 md:static w-full md:w-1/3 bg-white shadow-2xl border-l border-gray-200 flex flex-col h-full animate-in slide-in-from-right-8 z-30">
                <div className="p-6 border-b border-gray-100 bg-gray-50 flex justify-between items-center shrink-0">
                  <div>
                    <h2 className="text-2xl font-black text-gray-800">Table {selectedTable.table_number}</h2>
                    <p className="text-sm font-bold text-gray-500 uppercase">{selectedTable.floor} • {getTableStatus(selectedTable).replace('_', ' ')}</p>
                  </div>
                  <button onClick={() => setSelectedTable(null)} className="bg-gray-200 hover:bg-gray-300 w-8 h-8 rounded-full text-gray-700 font-bold flex items-center justify-center">✕</button>
                </div>
                <div className="flex-1 overflow-y-auto p-6">
                  {selectedTable.needs_help && <button onClick={() => resolveHelp(selectedTable.id)} className="w-full bg-red-100 text-red-700 font-bold py-3 rounded-xl border border-red-200 mb-6 hover:bg-red-200 transition flex items-center justify-center gap-2"><span>✔️</span> Mark Help as Resolved</button>}
                  {getTableOrders(selectedTable.id).length === 0 ? (<div className="h-full flex flex-col items-center justify-center text-gray-400"><span className="text-5xl mb-4">🪑</span><p className="font-bold">Table is currently empty.</p></div>) : (
                    <div className="space-y-4">
                      <h3 className="font-bold text-gray-400 uppercase tracking-widest text-xs border-b pb-2">Running Tab</h3>
                      {getTableOrders(selectedTable.id).map(order => (
                        <div key={order.id} className="space-y-3 bg-gray-50 p-3 rounded-xl border border-gray-100 mb-4">
                          {order.items.map((item, idx) => (
                            <div key={idx} className="flex justify-between items-center text-gray-800 border-b border-gray-200 pb-2 last:border-0 last:pb-0">
                              <span className="font-semibold text-sm">
                                <span className="text-gray-400 mr-2">{item.quantity}x</span>{item.menu_item_name}
                              </span>
                              {/* 🚀 FIXED: Individual Item Delete Button */}
                              <button onClick={() => deleteSingleItem(item.id)} className="text-gray-400 hover:text-red-500 transition px-2" title="Remove Item">🗑️</button>
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                {getTableOrders(selectedTable.id).length > 0 && (
                  <div className="p-6 bg-gray-900 text-white shrink-0">
                    <div className="flex justify-between items-end mb-6"><span className="font-bold text-gray-400">Tab Total</span><span className="text-3xl font-black text-green-400">₹{(getTableOrders(selectedTable.id).reduce((sum, o) => sum + parseFloat(o.subtotal), 0) * (1 + (taxRate / 100))).toFixed(2)}</span></div>
                    <div className="space-y-3">
                      {/* 🚀 FIXED: Two separate buttons for Cash and Online */}
                      <div className="grid grid-cols-2 gap-2">
                        <button onClick={() => checkoutTable(getTableOrders(selectedTable.id), 'CASH')} className="w-full bg-green-500 hover:bg-green-400 text-gray-900 font-black py-4 rounded-xl transition shadow-lg active:scale-95 flex justify-center items-center gap-2"><span>💵</span> Paid Cash</button>
                        <button onClick={() => checkoutTable(getTableOrders(selectedTable.id), 'ONLINE')} className="w-full bg-blue-500 hover:bg-blue-400 text-gray-900 font-black py-4 rounded-xl transition shadow-lg active:scale-95 flex justify-center items-center gap-2"><span>📱</span> Paid Online</button>
                      </div>
                      <button onClick={() => cancelFakeOrder(getTableOrders(selectedTable.id))} className="w-full bg-gray-800 hover:bg-red-600 text-gray-300 hover:text-white font-bold py-3 rounded-xl border border-gray-700 transition flex justify-center items-center gap-2"><span>🗑️</span> Delete Entire Tab</button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 🚀 FIXED: POS LAYOUT SCROLLS PERFECTLY ON MOBILE */}
      {activeView === 'pos' && (
        <div className="flex-1 flex flex-col lg:flex-row gap-6 p-4 md:p-6 overflow-y-auto lg:overflow-hidden">
          
          <div className="flex-1 flex flex-col lg:h-full lg:overflow-hidden">
            <div className="mb-4 shrink-0">
              <input type="text" placeholder="🔍 Search for a dish..." value={posSearch} onChange={(e) => setPosSearch(e.target.value)} className="w-full px-4 py-3 rounded-xl bg-white border border-gray-200 focus:outline-none focus:border-gray-900 font-bold text-gray-700 shadow-sm" />
            </div>
            <div className="flex gap-2 overflow-x-auto pb-4 scrollbar-hide shrink-0">
              <button onClick={() => setPosCategory('All')} className={`whitespace-nowrap px-5 py-2 rounded-xl text-sm font-bold transition ${posCategory === 'All' ? 'bg-gray-900 text-white' : 'bg-white text-gray-600 border border-gray-200'}`}>All Items</button>
              {activePosCategories.map(cat => (<button key={cat.id} onClick={() => setPosCategory(cat.id)} className={`whitespace-nowrap px-5 py-2 rounded-xl text-sm font-bold transition ${posCategory === cat.id ? 'bg-gray-900 text-white' : 'bg-white text-gray-600 border border-gray-200'}`}>{cat.name}</button>))}
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 overflow-y-auto pb-6">
              {filteredPosMenu.map(item => (
                <div key={item.id} onClick={() => handlePosQuantity(item, 1)} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-200 cursor-pointer hover:border-blue-400 hover:shadow-md transition flex flex-col justify-between active:scale-95">
                  <div><div className="flex items-center gap-2 mb-2"><span className={`w-3 h-3 rounded-full ${item.is_veg ? 'bg-green-500' : 'bg-red-500'}`}></span><h3 className="font-bold text-gray-800 text-sm leading-tight">{item.name}</h3></div></div>
                  <div className="mt-4 font-black text-gray-900">₹{item.price}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="w-full lg:w-96 bg-white rounded-3xl shadow-lg border border-gray-200 flex flex-col lg:h-full shrink-0">
            <div className="p-6 border-b border-gray-100 bg-gray-50 rounded-t-3xl shrink-0"><h2 className="text-xl font-black text-gray-800 flex justify-between items-center">Takeaway Cart<span className="bg-blue-100 text-blue-700 text-sm py-1 px-3 rounded-full">{posCart.reduce((s, i) => s + i.quantity, 0)} items</span></h2></div>
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {posCart.length === 0 ? (<div className="h-full min-h-[150px] flex flex-col items-center justify-center text-gray-400"><span className="text-4xl mb-2">🛍️</span><p className="font-medium">Tap items to build order</p></div>) : (
                posCart.map(item => (
                  <div key={item.id} className="flex justify-between items-center bg-gray-50 p-3 rounded-xl border border-gray-100">
                    <div className="flex-1 pr-2"><p className="font-bold text-sm text-gray-800 line-clamp-1">{item.name}</p><p className="text-xs text-gray-500">₹{item.price}</p></div>
                    <div className="flex items-center gap-3 bg-white rounded-lg shadow-sm border border-gray-200 p-1">
                      <button onClick={() => handlePosQuantity(item, -1)} className="w-7 h-7 flex items-center justify-center font-bold text-gray-600 hover:bg-red-50 hover:text-red-600 rounded-md transition">-</button><span className="font-bold text-sm w-4 text-center">{item.quantity}</span><button onClick={() => handlePosQuantity(item, 1)} className="w-7 h-7 flex items-center justify-center font-bold text-gray-600 hover:bg-green-50 hover:text-green-600 rounded-md transition">+</button>
                    </div>
                  </div>
                ))
              )}
            </div>
            
            <div className="p-6 bg-gray-900 text-white rounded-b-3xl mt-auto shadow-inner shrink-0">
              
              {/* 🚀 FIXED: Customer Details Inputs for Takeaway */}
              <div className="bg-gray-800 p-4 rounded-xl mb-4 border border-gray-700">
                <p className="text-xs text-gray-400 uppercase font-bold tracking-wider mb-2">Customer Details</p>
                <input type="text" placeholder="Name (Required)" value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="w-full bg-gray-900 border border-gray-600 text-white text-sm font-bold rounded-lg py-2 px-3 mb-2 focus:outline-none focus:border-blue-500" />
                <input type="text" placeholder="Phone (Optional)" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} className="w-full bg-gray-900 border border-gray-600 text-white text-sm font-bold rounded-lg py-2 px-3 focus:outline-none focus:border-blue-500" />
              </div>

              <div className="flex justify-between text-sm text-gray-400 mb-1"><span>Subtotal</span><span>₹{posSubtotal.toFixed(2)}</span></div>
              <div className="flex justify-between text-sm text-gray-400 mb-3 pb-3 border-b border-gray-700"><span>Taxes ({taxRate}%)</span><span>₹{posTax.toFixed(2)}</span></div>
              <div className="flex justify-between items-end mb-6"><span className="font-bold text-gray-300">Total</span><span className="text-3xl font-black text-green-400">₹{posGrandTotal.toFixed(2)}</span></div>
              <div className="grid grid-cols-2 gap-3">
                <button onClick={() => handleTakeawayCheckout('PENDING')} disabled={posCart.length === 0 || isProcessing} className="bg-green-600 hover:bg-green-500 text-white font-bold py-3 rounded-xl transition flex justify-center items-center gap-2 active:scale-95 disabled:opacity-50">✅ Send to Kitchen (To Pay)</button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Custom Alert Component */}
      <CustomAlert isOpen={alert.isOpen} title={alert.title} message={alert.message} type={alert.type} onClose={() => setAlert({ ...alert, isOpen: false })} />
    </div>
  );
};

export default WaiterDashboard;