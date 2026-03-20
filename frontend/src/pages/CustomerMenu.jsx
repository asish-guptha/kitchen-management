import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import CustomAlert from '../components/CustomAlert';

const CustomerMenu = () => {
  const { tableId } = useParams(); 
  
  const [menuItems, setMenuItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [myTab, setMyTab] = useState(null); 
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState(''); 
  const [isLoading, setIsLoading] = useState(true);
  
  const [cart, setCart] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [alert, setAlert] = useState({ isOpen: false, title: '', message: '', type: 'info' });

  // 🚀 NEW STATE: Controls the visibility of the Tab Modal
  const [isTabModalOpen, setIsTabModalOpen] = useState(false);

  const fetchMenuData = async () => {
    try {
      const [menuRes, catRes, ordersRes] = await Promise.all([
        axios.get('http://127.0.0.1:8000/api/menu/'),
        axios.get('http://127.0.0.1:8000/api/categories/'),
        axios.get('http://127.0.0.1:8000/api/orders/')
      ]);
      
      const availableItems = menuRes.data.filter(item => item.is_available);
      setMenuItems(availableItems);
      setCategories(catRes.data);

      const activeOrder = ordersRes.data.find(o => 
        String(o.table) === String(tableId) && 
        (o.status === 'ACTIVE' || o.status === 'BILLED')
      );
      setMyTab(activeOrder || null);

      setIsLoading(false);
    } catch (error) {
      console.error("Error fetching menu:", error);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMenuData();
    const interval = setInterval(fetchMenuData, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleCallWaiter = async () => {
    try {
      await axios.patch(`http://127.0.0.1:8000/api/tables/${tableId}/`, { needs_help: true });
      setAlert({ isOpen: true, title: 'Help is on the way!', message: 'A waiter has been notified.', type: 'success' });
    } catch (error) { setAlert({ isOpen: true, title: 'Error', message: 'Could not call waiter.', type: 'error' }); }
  };

  // 🚀 NEW LOGIC: Ask for the bill!
  const handleRequestBill = async () => {
    if (!myTab) return;
    try {
      // Changes status to BILLED so the Waiter Dashboard turns yellow!
      await axios.patch(`http://127.0.0.1:8000/api/orders/${myTab.id}/`, { status: 'BILLED' });
      setIsTabModalOpen(false);
      setAlert({ isOpen: true, title: 'Bill Requested!', message: 'Your waiter is bringing the bill.', type: 'success' });
      fetchMenuData();
    } catch (error) {
      setAlert({ isOpen: true, title: 'Error', message: 'Could not request bill. Please call waiter.', type: 'error' });
    }
  };

  const handleAddToCart = (item, delta) => {
    setCart(prev => {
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

  const activeCategoryIds = [...new Set(menuItems.map(i => i.category))];
  const activeCategories = categories.filter(c => activeCategoryIds.includes(c.id));
  
  const filteredMenu = menuItems
    .filter(item => activeCategory === 'All' || item.category === activeCategory)
    .filter(item => item.name.toLowerCase().includes(searchQuery.toLowerCase()));

  const cartTotal = cart.reduce((sum, item) => sum + (parseFloat(item.price) * item.quantity), 0);

  const placeOrder = async () => {
    if (cart.length === 0) return;
    setIsProcessing(true);
    try {
      let orderIdToUse;
      if (myTab) {
        orderIdToUse = myTab.id;
        await axios.patch(`http://127.0.0.1:8000/api/orders/${myTab.id}/`, {
          subtotal: parseFloat(myTab.subtotal) + cartTotal
        });
      } else {
        const orderRes = await axios.post('http://127.0.0.1:8000/api/orders/', { 
          table: tableId, order_type: 'DINE_IN', subtotal: cartTotal, status: 'ACTIVE', payment_method: 'PENDING' 
        });
        orderIdToUse = orderRes.data.id;
      }
      
      const updatePromises = cart.map(item => axios.post('http://127.0.0.1:8000/api/order-items/', { 
        order: orderIdToUse, menu_item: item.id, quantity: item.quantity, status: 'RECEIVED' 
      }));
      
      await Promise.all(updatePromises);
      setCart([]);
      fetchMenuData(); 
      setAlert({ isOpen: true, title: 'Order Sent!', message: 'The kitchen has received your order.', type: 'success' });
    } catch (error) {
      setAlert({ isOpen: true, title: 'Order Failed', message: 'Please try again or call a waiter.', type: 'error' });
    } finally { setIsProcessing(false); }
  };

  if (isLoading) return (
    <div className="w-full mx-auto p-4 md:p-8 lg:px-16 animate-pulse bg-gray-50 min-h-screen">
      <div className="flex justify-between items-center mb-6">
        <div><div className="h-8 bg-gray-300 rounded w-48 mb-2"></div><div className="h-4 bg-gray-200 rounded w-24"></div></div>
        <div className="h-10 bg-gray-300 rounded-xl w-32"></div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2, 3, 4, 5, 6].map(i => (
          <div key={i} className="flex justify-between items-center bg-white p-4 rounded-xl border border-gray-100">
            <div><div className="h-5 bg-gray-300 rounded w-32 mb-2"></div><div className="h-4 bg-gray-200 rounded w-16"></div></div>
            <div className="w-24 h-24 bg-gray-200 rounded-lg"></div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="w-full min-h-screen bg-gray-50 pb-32 font-sans relative">
      
      {/* Header Area */}
      <div className="bg-white px-4 md:px-8 py-5 shadow-sm sticky top-0 z-20">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-black text-gray-900 tracking-tight">Darshana's Kitchen</h1>
            <p className="text-sm font-bold text-gray-500 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-green-500 inline-block"></span> Table {tableId}
            </p>
          </div>
          
          {/* 🚀 NEW: Buttons arranged neatly next to each other */}
          <div className="flex items-center gap-2 w-full md:w-auto">
            {myTab && myTab.items && myTab.items.length > 0 && (
              <button 
                onClick={() => setIsTabModalOpen(true)} 
                className="flex-1 md:flex-none bg-gray-900 text-white hover:bg-gray-800 border border-gray-900 px-4 py-2 rounded-xl font-bold transition flex items-center justify-center gap-2 shadow-sm active:scale-95 whitespace-nowrap"
              >
                🧾 My Tab
              </button>
            )}
            <button 
              onClick={handleCallWaiter} 
              className="flex-1 md:flex-none bg-red-50 text-red-600 hover:bg-red-600 hover:text-white border border-red-200 px-4 py-2 rounded-xl font-bold transition flex items-center justify-center gap-2 shadow-sm active:scale-95 whitespace-nowrap"
            >
              🛎️ Call Waiter
            </button>
          </div>
        </div>

        <div className="mb-4">
          <input type="text" placeholder="🔍 Search for a dish..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full px-4 py-3 rounded-xl bg-gray-50 border border-gray-200 focus:outline-none focus:border-gray-900 font-bold text-gray-700 shadow-inner" />
        </div>

        <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-2">
          <button onClick={() => setActiveCategory('All')} className={`whitespace-nowrap px-5 py-2 rounded-full text-sm font-black transition ${activeCategory === 'All' ? 'bg-gray-900 text-white shadow-md' : 'bg-gray-100 text-gray-600 border border-gray-200'}`}>All</button>
          {activeCategories.map(cat => ( <button key={cat.id} onClick={() => setActiveCategory(cat.id)} className={`whitespace-nowrap px-5 py-2 rounded-full text-sm font-black transition ${activeCategory === cat.id ? 'bg-gray-900 text-white shadow-md' : 'bg-gray-100 text-gray-600 border border-gray-200'}`}>{cat.name}</button> ))}
        </div>
      </div>

      <div className="p-4 md:p-8">
        {/* Menu Grid */}
        {filteredMenu.length === 0 ? (
          <div className="text-center py-20 text-gray-400"><span className="text-5xl">🍽️</span><p className="mt-4 font-bold text-lg">No dishes found.</p></div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {filteredMenu.map(item => {
              const cartItem = cart.find(i => i.id === item.id);
              const quantity = cartItem ? cartItem.quantity : 0;

              return (
                <div key={item.id} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex justify-between items-center gap-4 hover:shadow-md transition">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1"><span className={`w-3 h-3 rounded-full border border-white shadow-sm ${item.is_veg ? 'bg-green-500' : 'bg-red-500'}`}></span><h3 className="font-bold text-gray-900 text-lg leading-tight">{item.name}</h3></div>
                    <p className="font-black text-gray-700 text-lg">₹{item.price}</p>
                    {item.description && <p className="text-sm text-gray-500 mt-1 line-clamp-2">{item.description}</p>}
                  </div>
                  <div className="flex flex-col items-center shrink-0">
                    <div className="w-24 h-24 bg-gray-100 rounded-xl mb-3 overflow-hidden shadow-sm relative"><img src={item.image ? item.image : `https://via.placeholder.com/150?text=${item.name.split(' ')[0]}`} alt={item.name} className={`w-full h-full object-cover transition duration-300 ${item.image ? 'opacity-100' : 'opacity-40 grayscale'}`} /></div>
                    {quantity === 0 ? ( <button onClick={() => handleAddToCart(item, 1)} className="w-full bg-white text-green-600 border border-green-200 hover:bg-green-50 font-black py-1.5 px-4 rounded-lg shadow-sm transition active:scale-95 text-sm uppercase tracking-wider">ADD</button> ) : ( <div className="flex items-center justify-between w-full bg-green-50 rounded-lg border border-green-200 shadow-sm p-1"><button onClick={() => handleAddToCart(item, -1)} className="w-8 h-8 flex items-center justify-center font-bold text-green-700 hover:bg-green-200 rounded-md transition">-</button><span className="font-black text-green-800 text-sm">{quantity}</span><button onClick={() => handleAddToCart(item, 1)} className="w-8 h-8 flex items-center justify-center font-bold text-green-700 hover:bg-green-200 rounded-md transition">+</button></div> )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {cart.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-white/90 backdrop-blur-md border-t border-gray-200 shadow-[0_-10px_40px_rgba(0,0,0,0.1)] z-50 animate-in slide-in-from-bottom-8">
          <div className="w-full mx-auto px-4 md:px-8 lg:px-16 flex items-center justify-between gap-4">
            <div><p className="text-xs font-bold text-gray-500 uppercase tracking-widest">{cart.reduce((s, i) => s + i.quantity, 0)} Items</p><p className="text-xl md:text-2xl font-black text-gray-900">₹{cartTotal.toFixed(2)}</p></div>
            <button onClick={placeOrder} disabled={isProcessing} className="w-full md:w-auto md:px-12 bg-green-600 hover:bg-green-500 text-white font-black text-lg py-4 rounded-2xl shadow-lg transition active:scale-95 disabled:opacity-50 flex justify-center items-center gap-2">{isProcessing ? 'Processing...' : 'Place Order'} <span>🍽️</span></button>
          </div>
        </div>
      )}

      {/* 🚀 THE NEW TAB MODAL */}
      {isTabModalOpen && myTab && (
        <div className="fixed inset-0 bg-black/60 z-[100] flex items-end md:items-center justify-center p-0 md:p-4">
          <div className="bg-white rounded-t-3xl md:rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-in slide-in-from-bottom-10 md:zoom-in duration-200 flex flex-col max-h-[90vh]">
            
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50 shrink-0">
              <h2 className="text-2xl font-black text-gray-800 flex items-center gap-2"><span>🧾</span> My Tab</h2>
              <button onClick={() => setIsTabModalOpen(false)} className="bg-gray-200 hover:bg-gray-300 text-gray-700 w-8 h-8 rounded-full font-bold flex items-center justify-center transition">✕</button>
            </div>
            
            <div className="p-6 space-y-3 overflow-y-auto flex-1 bg-white">
              {myTab.items.map((item, idx) => (
                <div key={idx} className="flex justify-between items-center bg-gray-50 p-3 rounded-xl border border-gray-100">
                  <span className="font-bold text-gray-800 text-sm md:text-base">
                    <span className="text-gray-500 mr-2">{item.quantity}x</span>
                    {item.menu_item_name}
                  </span>
                  <span className={`text-[10px] md:text-xs font-black px-2 py-1 rounded tracking-wider uppercase ${
                    item.status === 'RECEIVED' ? 'bg-yellow-100 text-yellow-700 border border-yellow-200' : 
                    item.status === 'PREPARING' ? 'bg-blue-100 text-blue-700 border border-blue-200' : 
                    item.status === 'READY' ? 'bg-indigo-100 text-indigo-700 border border-indigo-200' : 
                    item.status === 'SERVED' ? 'bg-green-100 text-green-700 border border-green-200' : 
                    'bg-gray-100 text-gray-600 border border-gray-200'
                  }`}>
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
            
            <div className="p-6 bg-gray-900 text-white shrink-0">
               <div className="flex justify-between items-center mb-6">
                 <span className="text-gray-400 font-bold">Total Amount</span>
                 <span className="text-3xl font-black text-green-400">₹{parseFloat(myTab.subtotal).toFixed(2)}</span>
               </div>
               
               {myTab.status === 'BILLED' ? (
                 <div className="w-full bg-yellow-500 text-yellow-950 font-black py-4 rounded-xl shadow-inner flex justify-center items-center gap-2 cursor-not-allowed">
                   <span>⏳</span> Bill Requested...
                 </div>
               ) : (
                 <button 
                   onClick={handleRequestBill} 
                   className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black py-4 rounded-xl transition shadow-lg active:scale-95 flex justify-center items-center gap-2"
                 >
                   🧾 Request Bill
                 </button>
               )}
            </div>

          </div>
        </div>
      )}

      <CustomAlert isOpen={alert.isOpen} title={alert.title} message={alert.message} type={alert.type} onClose={() => setAlert({ ...alert, isOpen: false })} />
    </div>
  );
};

export default CustomerMenu;