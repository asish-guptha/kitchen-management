import React, { useState, useEffect } from 'react';
import axios from 'axios';
import CustomAlert from '../components/CustomAlert';

const AdminPanel = () => {
  const [activeTab, setActiveTab] = useState('analytics'); 

  const [menuItems, setMenuItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [tables, setTables] = useState([]);
  const [dbCategories, setDbCategories] = useState([]); 
  const [stats, setStats] = useState({ revenue: 0, activeOrders: 0, itemsSold: 0, rawOrders: [] });
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [alert, setAlert] = useState({ isOpen: false, title: '', message: '', type: 'info' });
  
  const [settings, setSettings] = useState(null);
  const [settingsForm, setSettingsForm] = useState({ tax_percentage: 5.0, manager_invite_code: '', kot_printing_enabled: true });

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editItemId, setEditItemId] = useState(null); 
  const [newItem, setNewItem] = useState({ name: '', category: '', price: '', description: '', is_veg: true, image: null });

  const [posCart, setPosCart] = useState([]);
  const [posCategory, setPosCategory] = useState('All');
  const [posSearch, setPosSearch] = useState(''); 
  const [posOrderType, setPosOrderType] = useState('TAKEAWAY');
  const [isProcessing, setIsProcessing] = useState(false);
  const [orderDateFilter, setOrderDateFilter] = useState(new Date().toISOString().split('T')[0]);

  const getAuthConfig = () => {
    const storedTokens = JSON.parse(localStorage.getItem('authTokens'));
    return { headers: { Authorization: `Bearer ${storedTokens?.access}` } };
  };

  const fetchAdminData = async () => {
    try {
      const config = getAuthConfig();
      const [menuRes, ordersRes, tablesRes, settingsRes, usersRes, catRes] = await Promise.all([
        axios.get('http://127.0.0.1:8000/api/menu/', config),
        axios.get('http://127.0.0.1:8000/api/orders/', config),
        axios.get('http://127.0.0.1:8000/api/tables/', config),
        axios.get('http://127.0.0.1:8000/api/settings/', config),
        axios.get('http://127.0.0.1:8000/api/users/', config),
        axios.get('http://127.0.0.1:8000/api/categories/', config) 
      ]);

      setMenuItems(menuRes.data);
      setOrders(ordersRes.data);
      setTables(tablesRes.data);
      setUsers(usersRes.data);
      setDbCategories(catRes.data);

      if (settingsRes.data.length > 0) {
        setSettings(settingsRes.data[0]);
        setSettingsForm({
          tax_percentage: settingsRes.data[0].tax_percentage,
          manager_invite_code: settingsRes.data[0].manager_invite_code,
          kot_printing_enabled: settingsRes.data[0].kot_printing_enabled
        });
      }

      const activeOrdersCount = ordersRes.data.filter(o => o.status === 'ACTIVE' || o.status === 'BILLED').length;
      const revenue = ordersRes.data.reduce((sum, o) => sum + parseFloat(o.subtotal || 0), 0);

      setStats({
        revenue: revenue,
        activeOrders: activeOrdersCount,
        itemsSold: menuRes.data.length,
        rawOrders: ordersRes.data
      });

      setIsLoading(false);
    } catch (error) {
      console.error("Error fetching admin data:", error);
      setIsLoading(false);
    }
  };

  useEffect(() => { 
    fetchAdminData(); 
    const interval = setInterval(fetchAdminData, 10000); 
    return () => clearInterval(interval); 
  }, []);

  const saveSettings = async (e) => { 
    e.preventDefault(); 
    try { 
      if (settings?.id) { 
        await axios.put(`http://127.0.0.1:8000/api/settings/${settings.id}/`, settingsForm, getAuthConfig()); 
        setAlert({ isOpen: true, title: 'Saved!', message: 'Settings updated.', type: 'success' }); 
      } 
    } catch (error) { setAlert({ isOpen: true, title: 'Error', message: 'Could not save.', type: 'error' }); } 
  };

  const handleRoleChange = async (userId, newRole) => { 
    try { 
      await axios.patch(`http://127.0.0.1:8000/api/users/${userId}/`, { role: newRole }, getAuthConfig()); 
      fetchAdminData(); 
      setAlert({ isOpen: true, title: 'Updated!', message: 'Role changed.', type: 'success' }); 
    } catch (error) { setAlert({ isOpen: true, title: 'Error', message: 'Failed to update.', type: 'error' }); } 
  };

  // 🚀 NEW: Delete Staff Member
  const handleDeleteUser = async (userId) => {
    if (!window.confirm("🚨 Are you sure you want to remove this staff member? This cannot be undone.")) return;
    try {
      await axios.delete(`http://127.0.0.1:8000/api/users/${userId}/`, getAuthConfig());
      fetchAdminData();
      setAlert({ isOpen: true, title: 'Deleted', message: 'Staff member removed.', type: 'warning' });
    } catch (error) { setAlert({ isOpen: true, title: 'Error', message: 'Could not delete staff.', type: 'error' }); }
  };

  const toggleAvailability = async (id, currentStatus) => { 
    setMenuItems(menuItems.map(item => item.id === id ? { ...item, is_available: !currentStatus } : item)); 
    try { await axios.patch(`http://127.0.0.1:8000/api/menu/${id}/`, { is_available: !currentStatus }, getAuthConfig()); } 
    catch (error) { fetchAdminData(); } 
  };

  // 🚀 NEW: Delete Dish
  const handleDeleteDish = async (dishId) => {
    if (!window.confirm("🚨 Delete this dish permanently?")) return;
    try {
      await axios.delete(`http://127.0.0.1:8000/api/menu/${dishId}/`, getAuthConfig());
      fetchAdminData();
      setAlert({ isOpen: true, title: 'Deleted', message: 'Dish removed from menu.', type: 'warning' });
    } catch (error) { setAlert({ isOpen: true, title: 'Error', message: 'Could not delete dish.', type: 'error' }); }
  };

  const handleAddCategory = async () => {
    const newCat = window.prompt("Enter new category name (e.g., Desserts):"); 
    if (newCat) { 
      try {
        await axios.post('http://127.0.0.1:8000/api/categories/', { name: newCat }, getAuthConfig());
        fetchAdminData(); 
        setAlert({ isOpen: true, title: 'Success', message: 'Category added!', type: 'success' }); 
      } catch(error) { setAlert({ isOpen: true, title: 'Error', message: 'Could not add category.', type: 'error' }); }
    }
  };

  const handleDeleteCategory = async (categoryId) => { 
    if (!window.confirm("🚨 Are you sure?")) return; 
    try { 
      await axios.delete(`http://127.0.0.1:8000/api/categories/${categoryId}/`, getAuthConfig()); 
      fetchAdminData(); 
      setAlert({ isOpen: true, title: 'Deleted', message: 'Category removed.', type: 'warning' }); 
    } catch (error) { setAlert({ isOpen: true, title: 'Error', message: 'Could not delete.', type: 'error' }); } 
  };

  // 🚀 NEW: The Cashier Function! Turns PENDING into PAID.
  const handleSettleBill = async (orderId, paymentMethod) => {
    try {
      await axios.patch(`http://127.0.0.1:8000/api/orders/${orderId}/`, {
        status: 'COMPLETED',
        payment_method: paymentMethod
      }, getAuthConfig());
      
      fetchAdminData(); // Refresh the list
      setAlert({ isOpen: true, title: 'Bill Settled', message: `Order #${orderId} marked as paid via ${paymentMethod}.`, type: 'success' });
    } catch (error) {
      setAlert({ isOpen: true, title: 'Error', message: 'Could not settle bill.', type: 'error' });
    }
  };

  const openEditModal = (item) => {
    setNewItem({ name: item.name, category: item.category, price: item.price, description: item.description || '', is_veg: item.is_veg, image: null });
    setEditItemId(item.id);
    setIsAddModalOpen(true);
  };

  const handleAddDish = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('name', newItem.name); formData.append('category', newItem.category);
    formData.append('price', newItem.price); formData.append('is_veg', newItem.is_veg);
    if (newItem.image) formData.append('image', newItem.image);

    const config = getAuthConfig();
    config.headers['Content-Type'] = 'multipart/form-data';

    try {
      if (editItemId) {
        await axios.patch(`http://127.0.0.1:8000/api/menu/${editItemId}/`, formData, config);
        setAlert({ isOpen: true, title: 'Updated!', message: 'Dish successfully edited.', type: 'success' });
      } else {
        await axios.post('http://127.0.0.1:8000/api/menu/', formData, config);
        setAlert({ isOpen: true, title: 'Success!', message: 'New dish added.', type: 'success' });
      }
      setIsAddModalOpen(false); setEditItemId(null);
      setNewItem({ name: '', category: '', price: '', description: '', is_veg: true, image: null });
      fetchAdminData();
    } catch (error) { setAlert({ isOpen: true, title: 'Failed', message: 'Check your inputs.', type: 'error' }); }
  };

  const exportReport = () => { 
    if (stats.rawOrders.length === 0) { setAlert({ isOpen: true, title: 'Notice', message: 'No orders.', type: 'info' }); return; } 
    const headers = ['Order ID', 'Table Number', 'Date & Time', 'Payment Method', 'Order Type', 'Subtotal']; 
    const csvRows = stats.rawOrders.map(order => [ order.id, order.table_number || 'Takeaway', `"${new Date(order.created_at).toLocaleString()}"`, order.payment_method || 'UNKNOWN', order.order_type, parseFloat(order.subtotal).toFixed(2) ]); 
    const csvContent = [headers.join(','), ...csvRows.map(row => row.join(','))].join('\n'); 
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' }); 
    const link = document.createElement("a"); 
    link.href = URL.createObjectURL(blob); 
    link.download = `Darshanas_Revenue_${new Date().toISOString().split('T')[0]}.csv`; 
    link.click(); 
  };
  
  const printReceiptWindow = (receiptData) => {
    const printContent = `
      <div style="font-family: monospace; width: 80mm; padding: 10px; color: black; background: white;">
        <h2 style="text-align: center; margin-bottom: 5px;">Darshana's Kitchen</h2>
        <p style="text-align: center; margin-top: 0; border-bottom: 1px dashed black; padding-bottom: 10px;">TAX INVOICE</p>
        <p style="font-size: 12px; margin: 5px 0;">Order #: ${receiptData.orderId}</p>
        <p style="font-size: 12px; margin: 5px 0;">Date: ${receiptData.time}</p>
        <p style="font-size: 12px; margin: 5px 0;">Type: ${receiptData.type === 'TAKEAWAY' ? 'Takeaway' : 'Walk-In'}</p>
        <p style="font-size: 12px; margin: 5px 0;">Payment: ${receiptData.method}</p>
        <hr style="border-top: 1px dashed black;" />
        <table style="width: 100%; text-align: left; font-size: 14px; margin-top: 10px;">
          <thead>
            <tr><th>Item</th><th style="text-align: center;">Qty</th><th style="text-align: right;">Amt</th></tr>
          </thead>
          <tbody>
            ${receiptData.items.map(item => `
              <tr><td style="padding: 5px 0;">${item.name}</td><td style="text-align: center; padding: 5px 0;">${item.quantity}</td><td style="text-align: right; padding: 5px 0;">₹${(parseFloat(item.price || 0) * item.quantity).toFixed(2)}</td></tr>
            `).join('')}
          </tbody>
        </table>
        <hr style="border-top: 1px dashed black; margin-top: 10px;" />
        <div style="text-align: right; font-size: 14px; margin-top: 10px;">
          <p style="margin: 5px 0;">Subtotal: ₹${receiptData.subtotal.toFixed(2)}</p>
          <p style="margin: 5px 0;">Tax: ₹${receiptData.tax.toFixed(2)}</p>
          <h3 style="font-size: 18px; margin: 10px 0; border-top: 1px solid black; padding-top: 5px;">Total: ₹${receiptData.total.toFixed(2)}</h3>
        </div>
        <hr style="border-top: 1px dashed black;" />
        <p style="text-align: center; font-weight: bold; margin-top: 15px;">Thank You!</p>
        <p style="text-align: center; font-size: 10px;">Please visit again</p>
      </div>
    `;

    const printWindow = window.open('', '_blank', 'width=400,height=600');
    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => { printWindow.print(); printWindow.close(); }, 250);
  };

  const handlePosQuantity = (item, delta) => { setPosCart(prev => { const existing = prev.find(i => i.id === item.id); if (!existing && delta > 0) return [...prev, { ...item, quantity: 1 }]; if (existing) { const newQty = existing.quantity + delta; if (newQty <= 0) return prev.filter(i => i.id !== item.id); return prev.map(i => i.id === item.id ? { ...i, quantity: newQty } : i); } return prev; }); };
  
  const posSubtotal = posCart.reduce((sum, item) => sum + (parseFloat(item.price) * item.quantity), 0); 
  const posTax = posSubtotal * ((settingsForm.tax_percentage || 5) / 100); 
  const posGrandTotal = posSubtotal + posTax;
  
  const handlePosCheckout = async (paymentMethod) => { 
    if (posCart.length === 0) return; 
    setIsProcessing(true); 
    try { 
      const config = getAuthConfig();
      // 🚀 FIXED: Status changed to ACTIVE so it goes to the Kitchen Display
      const orderRes = await axios.post('http://127.0.0.1:8000/api/orders/', { order_type: posOrderType, subtotal: posSubtotal, status: 'ACTIVE', payment_method: paymentMethod }, config); 
      const updatePromises = posCart.map(item => axios.post('http://127.0.0.1:8000/api/order-items/', { order: orderRes.data.id, menu_item: item.id, quantity: item.quantity, status: 'RECEIVED' }, config)); 
      await Promise.all(updatePromises); 
      
      const receiptData = { orderId: orderRes.data.id, type: posOrderType, method: paymentMethod, items: posCart.map(i => ({...i, price: i.price})), subtotal: posSubtotal, tax: posTax, total: posGrandTotal, time: new Date().toLocaleString() }; 
      setPosCart([]); fetchAdminData(); 
      setAlert({ isOpen: true, title: 'Order Complete!', message: `Ticket #${orderRes.data.id} sent to kitchen.`, type: 'success' }); 
      
      printReceiptWindow(receiptData);
    } catch (error) { setAlert({ isOpen: true, title: 'Checkout Failed', message: 'Could not process order.', type: 'error' }); } finally { setIsProcessing(false); } 
  };

  const reprintReceipt = (order) => { 
    const taxRate = settingsForm.tax_percentage || 5; 
    const subtotal = parseFloat(order.subtotal); 
    const taxAmount = subtotal * (taxRate / 100); 
    const receiptData = { orderId: order.id, type: order.order_type, method: order.payment_method, items: order.items.map(i => { const actualDish = menuItems.find(m => m.id === i.menu_item); return { name: i.menu_item_name, quantity: i.quantity, price: actualDish ? parseFloat(actualDish.price) : 0 }; }), subtotal: subtotal, tax: taxAmount, total: subtotal + taxAmount, time: new Date(order.created_at).toLocaleString() }; 
    printReceiptWindow(receiptData);
  };

  if (isLoading) return (
    <div className="flex min-h-[calc(100vh-64px)] bg-gray-50 font-sans overflow-hidden">
      <div className="w-64 bg-gray-900 p-4 space-y-4 hidden md:block">
        <div className="h-8 bg-gray-800 rounded w-3/4 mb-8 mt-2 mx-2"></div>
        {[1, 2, 3, 4, 5, 6].map(i => (<div key={i} className="h-12 bg-gray-800 rounded-xl animate-pulse"></div>))}
      </div>
      <div className="flex-1 p-8">
        <div className="flex justify-between mb-8"><div className="h-10 w-48 bg-gray-300 rounded-lg animate-pulse"></div><div className="h-10 w-32 bg-gray-300 rounded-lg animate-pulse"></div></div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">{[1, 2, 3, 4].map(i => (<div key={i} className="h-28 bg-gray-200 rounded-xl animate-pulse"></div>))}</div>
        <div className="h-[50vh] bg-white border border-gray-100 rounded-xl animate-pulse shadow-sm"></div>
      </div>
    </div>
  );

  const availableMenuForPos = menuItems.filter(item => item.is_available);
  const activeCategoryIds = [...new Set(availableMenuForPos.map(i => i.category))];
  const activePosCategories = dbCategories.filter(c => activeCategoryIds.includes(c.id));
  
  const filteredPosMenu = availableMenuForPos
    .filter(item => posCategory === 'All' || item.category === posCategory)
    .filter(item => item.name.toLowerCase().includes(posSearch.toLowerCase()));

  return (
    <>
      <div className="flex min-h-[calc(100vh-64px)] bg-gray-50 font-sans">
        
        {/* SIDEBAR */}
        <div className="w-64 bg-gray-900 text-white shadow-xl flex flex-col hidden md:flex z-10">
          <div className="p-6 border-b border-gray-800"><h2 className="text-xl font-black tracking-widest uppercase text-gray-400">Control Center</h2></div>
          <div className="flex-1 p-4 space-y-2 overflow-y-auto scrollbar-hide">
            <SidebarBtn icon="📊" label="Analytics" active={activeTab === 'analytics'} onClick={() => setActiveTab('analytics')} />
            <SidebarBtn icon="🛍️" label="Walk-In POS" active={activeTab === 'pos'} onClick={() => setActiveTab('pos')} />
            <SidebarBtn icon="🥩" label="Inventory" active={activeTab === 'inventory'} onClick={() => setActiveTab('inventory')} />
            <SidebarBtn icon="🏷️" label="Categories" active={activeTab === 'categories'} onClick={() => setActiveTab('categories')} />
            <SidebarBtn icon="👥" label="Staff & Users" active={activeTab === 'users'} onClick={() => setActiveTab('users')} />
            <SidebarBtn icon="⚙️" label="Settings" active={activeTab === 'settings'} onClick={() => setActiveTab('settings')} />
          </div>
        </div>

        {/* MAIN CONTENT AREA */}
        <div className="flex-1 p-4 md:p-8 overflow-y-auto h-[calc(100vh-64px)]">
          
          {/* TAB 1: ANALYTICS */}
          {activeTab === 'analytics' && ( 
            <div className="animate-in fade-in duration-300"> 
              <div className="flex justify-between items-center mb-8"><h1 className="text-3xl font-bold text-gray-800">Overview</h1><button onClick={exportReport} className="bg-gray-800 text-white px-4 py-2 rounded-lg font-semibold hover:bg-gray-700 transition flex items-center gap-2"><span>⬇️</span> Export CSV</button></div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8"> 
                <StatCard title="Total Revenue" value={`₹${stats.revenue.toFixed(2)}`} color="green" /> <StatCard title="Active Tabs" value={stats.activeOrders} color="blue" /> <StatCard title="Items Sold" value={stats.itemsSold} color="purple" /> <StatCard title="Active Menu Items" value={availableMenuForPos.length} color="orange" /> 
              </div> 
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden mt-8">
                <div className="p-6 border-b border-gray-100 bg-gray-50 flex justify-between items-center flex-wrap gap-4">
                  <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2"><span>🧾</span> Daily Transactions</h2>
                  <div className="flex items-center gap-3"><label className="text-sm font-bold text-gray-600">Filter Date:</label><input type="date" value={orderDateFilter} onChange={(e) => setOrderDateFilter(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm font-bold text-gray-700 focus:outline-none focus:border-blue-500" /><button onClick={() => setOrderDateFilter('')} className="text-xs text-gray-500 hover:text-gray-900 font-bold underline">Clear</button></div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[600px]"> 
                    <thead> 
                      <tr className="bg-white text-gray-400 text-xs uppercase tracking-wider border-b border-gray-100"> 
                        <th className="p-4 font-semibold">Order ID</th>
                        <th className="p-4 font-semibold">Table</th>
                        <th className="p-4 font-semibold">Date & Time</th>
                        {/* 🚀 FIXED: Added Payment Method Header */}
                        <th className="p-4 font-semibold text-center">Payment</th>
                        <th className="p-4 font-semibold text-right">Subtotal</th>
                        <th className="p-4 font-semibold text-center">Action</th>
                      </tr> 
                    </thead> 
                    <tbody className="divide-y divide-gray-100 text-sm"> 
                      {stats.rawOrders.filter(order => orderDateFilter === '' || order.created_at.startsWith(orderDateFilter)).map(order => (
                        <tr key={order.id} className="hover:bg-gray-50 transition"> 
                          <td className="p-4 font-bold text-gray-800">#{order.id}</td> 
                          <td className="p-4 text-gray-600 font-bold">{order.table_number ? `T-${order.table_number}` : 'Takeaway'}</td>
                          <td className="p-4 text-gray-600">{new Date(order.created_at).toLocaleString()}</td> 
                          {/* 🚀 FIXED: Added Payment Method Badge */}
                          {/* 🚀 FIXED: Interactive Cashier Buttons for PENDING orders */}
                          <td className="p-4 text-center">
                            {order.payment_method === 'PENDING' || !order.payment_method ? (
                              <div className="flex flex-col gap-1 items-center">
                                <span className="text-[10px] font-black tracking-wider px-2 py-0.5 rounded border uppercase bg-red-100 text-red-700 border-red-200 animate-pulse mb-1">
                                  PENDING
                                </span>
                                <div className="flex gap-1">
                                  <button onClick={() => handleSettleBill(order.id, 'CASH')} className="bg-green-500 hover:bg-green-600 text-white text-[10px] font-bold px-2 py-1 rounded transition">CASH</button>
                                  <button onClick={() => handleSettleBill(order.id, 'ONLINE')} className="bg-blue-500 hover:bg-blue-600 text-white text-[10px] font-bold px-2 py-1 rounded transition">ONLINE</button>
                                </div>
                              </div>
                            ) : (
                              <span className={`text-[10px] font-black tracking-wider px-2 py-1 rounded border uppercase ${order.payment_method === 'CASH' ? 'bg-green-100 text-green-700 border-green-200' : 'bg-blue-100 text-blue-700 border-blue-200'}`}>
                                {order.payment_method}
                              </span>
                            )}
                          </td>
                          <td className="p-4 font-bold text-gray-800 text-right">₹{parseFloat(order.subtotal).toFixed(2)}</td> 
                          <td className="p-4 flex justify-center"><button onClick={() => reprintReceipt(order)} className="bg-gray-100 text-gray-600 border border-gray-200 hover:bg-gray-800 hover:text-white hover:border-gray-800 px-4 py-1.5 rounded-lg font-bold transition flex items-center gap-2">🖨️ Print Bill</button></td> 
                        </tr> 
                      ))} 
                    </tbody> 
                  </table>
                </div>
              </div>
            </div> 
          )}

          {/* TAB 2: USER MANAGEMENT */}
          {activeTab === 'users' && ( 
            <div className="animate-in fade-in duration-300">
              <div className="flex justify-between items-center mb-8"><h1 className="text-3xl font-bold text-gray-800">Staff Management</h1></div>
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50 text-gray-500 text-sm uppercase tracking-wider border-b border-gray-100">
                      <th className="p-4 font-semibold">Name</th><th className="p-4 font-semibold">Username</th><th className="p-4 font-semibold">Current Role</th><th className="p-4 font-semibold text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-sm">
                    {users.map((u) => (
                      <tr key={u.id} className="hover:bg-gray-50 transition">
                        <td className="p-4 font-bold text-gray-800">{u.first_name || u.username}</td>
                        <td className="p-4 text-gray-600">{u.username}</td>
                        <td className="p-4 font-bold text-blue-600">{u.role || 'USER'}</td>
                        <td className="p-4 flex justify-center gap-3">
                          <select value={u.role || 'USER'} onChange={(e) => handleRoleChange(u.id, e.target.value)} className="border border-gray-300 rounded p-1 text-xs font-bold bg-white outline-none">
                            <option value="USER">Pending</option><option value="WAITER">Waiter</option><option value="KITCHEN">Kitchen</option><option value="ADMIN">Admin</option>
                          </select>
                          {/* 🚀 FIXED: Delete Staff Button */}
                          <button onClick={() => handleDeleteUser(u.id)} className="text-red-500 hover:text-red-700 hover:bg-red-50 p-1.5 rounded transition" title="Remove Staff">🗑️</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div> 
          )}
          
          {/* TAB 3: INVENTORY */}
          {activeTab === 'inventory' && ( 
            <div className="animate-in fade-in duration-300"> 
              <div className="flex justify-between items-center mb-8"> 
                <h1 className="text-3xl font-bold text-gray-800">Menu & Inventory</h1> 
                <button onClick={() => { setEditItemId(null); setNewItem({ name: '', category: '', price: '', description: '', is_veg: true, image: null }); setIsAddModalOpen(true); }} className="bg-blue-600 text-white px-4 py-2 rounded shadow hover:bg-blue-700 font-semibold text-sm transition">+ Add New Dish</button> 
              </div> 
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden"> 
                <table className="w-full text-left border-collapse"> 
                  <thead> <tr className="bg-gray-50 text-gray-500 text-sm uppercase tracking-wider border-b border-gray-100"> <th className="p-4 font-semibold">Item Name</th><th className="p-4 font-semibold">Category</th><th className="p-4 font-semibold">Price (₹)</th><th className="p-4 font-semibold text-center">Actions</th> </tr> </thead> 
                  <tbody className="divide-y divide-gray-100"> 
                    {menuItems.map(item => ( 
                      <tr key={item.id} className={`transition ${item.is_available ? 'hover:bg-gray-50' : 'bg-red-50 opacity-75'}`}> 
                        <td className="p-4 font-bold text-gray-800"><span className={`inline-block w-2 h-2 rounded-full mr-2 ${item.is_veg ? 'bg-green-500' : 'bg-red-500'}`}></span>{item.name}</td> 
                        <td className="p-4 text-gray-600"><span className="bg-gray-100 border px-2 py-1 rounded text-xs font-semibold">{dbCategories.find(c => c.id === item.category)?.name || 'Unknown'}</span></td> 
                        <td className="p-4 font-bold text-gray-700">₹{item.price}</td> 
                        <td className="p-4 flex justify-center gap-4 items-center">
                          <button onClick={() => toggleAvailability(item.id, item.is_available)} className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors duration-300 ${item.is_available ? 'bg-green-500' : 'bg-gray-400'}`} title={item.is_available ? 'Mark Unavailable' : 'Mark Available'}><div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-300 ${item.is_available ? 'translate-x-6' : 'translate-x-0'}`}></div></button>
                          {/* 🚀 FIXED: Edit and Delete Dish Buttons side by side */}
                          <div className="flex border border-gray-200 rounded-lg overflow-hidden shadow-sm">
                            <button onClick={() => openEditModal(item)} className="bg-gray-50 hover:bg-blue-50 text-blue-600 px-3 py-1 font-bold text-xs border-r border-gray-200 transition">Edit</button>
                            <button onClick={() => handleDeleteDish(item.id)} className="bg-gray-50 hover:bg-red-50 text-red-600 px-3 py-1 font-bold text-xs transition" title="Delete Dish">🗑️</button>
                          </div>
                        </td> 
                      </tr> 
                    ))} 
                  </tbody> 
                </table> 
              </div> 
            </div> 
          )}

          {/* TAB 4: CATEGORIES */}
          {activeTab === 'categories' && ( <div className="animate-in fade-in duration-300"><div className="flex justify-between items-center mb-8"><h1 className="text-3xl font-bold text-gray-800">Menu Categories</h1><button onClick={handleAddCategory} className="bg-gray-900 text-white px-5 py-2.5 rounded-xl font-bold shadow-md hover:bg-gray-800 transition flex items-center gap-2"><span>➕</span> Add Category</button></div><div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden"><table className="w-full text-left border-collapse"><thead><tr className="bg-gray-50 text-gray-500 text-sm uppercase tracking-wider border-b border-gray-100"><th className="p-4 font-semibold">Category ID</th><th className="p-4 font-semibold">Category Name</th><th className="p-4 font-semibold text-center">Action</th></tr></thead><tbody className="divide-y divide-gray-100">{dbCategories.map(cat => (<tr key={cat.id} className="hover:bg-gray-50 transition"><td className="p-4 font-bold text-gray-400">#{cat.id}</td><td className="p-4 font-black text-gray-800 text-lg">{cat.name}</td><td className="p-4 flex justify-center gap-3"><button onClick={() => handleDeleteCategory(cat.id)} className="bg-red-50 text-red-600 hover:bg-red-600 hover:text-white px-3 py-1 rounded-lg text-xs font-bold transition border border-red-200">Delete</button></td></tr>))}</tbody></table></div></div> )}

          {/* TAB 5: POS */}
          {activeTab === 'pos' && (
            <div className="animate-in fade-in duration-300 flex flex-col lg:flex-row gap-6 h-full pb-10">
              <div className="flex-1 flex flex-col">
                <div className="mb-4">
                  <input type="text" placeholder="🔍 Search for a dish..." value={posSearch} onChange={(e) => setPosSearch(e.target.value)} className="w-full px-4 py-3 rounded-xl bg-white border border-gray-200 focus:outline-none focus:border-gray-900 font-bold text-gray-700 shadow-sm" />
                </div>
                <div className="flex gap-2 overflow-x-auto pb-4 scrollbar-hide">
                  <button onClick={() => setPosCategory('All')} className={`whitespace-nowrap px-5 py-2 rounded-xl text-sm font-bold transition ${posCategory === 'All' ? 'bg-gray-900 text-white' : 'bg-white text-gray-600 border border-gray-200'}`}>All Items</button>
                  {activePosCategories.map(cat => ( <button key={cat.id} onClick={() => setPosCategory(cat.id)} className={`whitespace-nowrap px-5 py-2 rounded-xl text-sm font-bold transition ${posCategory === cat.id ? 'bg-gray-900 text-white' : 'bg-white text-gray-600 border border-gray-200'}`}>{cat.name}</button> ))}
                </div>
                <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 overflow-y-auto pr-2 pb-20">
                  {filteredPosMenu.map(item => (
                    <div key={item.id} onClick={() => handlePosQuantity(item, 1)} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 cursor-pointer hover:border-blue-400 hover:shadow-md transition flex flex-col justify-between active:scale-95">
                      <div><div className="flex items-center gap-2 mb-2"><span className={`w-3 h-3 rounded-full ${item.is_veg ? 'bg-green-500' : 'bg-red-500'}`}></span><h3 className="font-bold text-gray-800 text-sm leading-tight">{item.name}</h3></div></div>
                      <div className="mt-4 font-black text-gray-900">₹{item.price}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Takeaway Cart Section */}
              <div className="w-full lg:w-96 bg-white rounded-3xl shadow-lg border border-gray-100 flex flex-col h-[75vh] sticky top-0"><div className="p-6 border-b border-gray-100 bg-gray-50 rounded-t-3xl"><h2 className="text-xl font-black text-gray-800 flex justify-between items-center">Current Ticket<span className="bg-blue-100 text-blue-700 text-sm py-1 px-3 rounded-full">{posCart.reduce((s, i) => s + i.quantity, 0)} items</span></h2></div><div className="flex-1 overflow-y-auto p-4 space-y-4">{posCart.length === 0 ? ( <div className="h-full flex flex-col items-center justify-center text-gray-400"><span className="text-4xl mb-2">🛒</span><p className="font-medium">Tap items to build order</p></div> ) : (posCart.map(item => (<div key={item.id} className="flex justify-between items-center bg-gray-50 p-3 rounded-xl border border-gray-100"><div className="flex-1 pr-2"><p className="font-bold text-sm text-gray-800 line-clamp-1">{item.name}</p><p className="text-xs text-gray-500">₹{item.price}</p></div><div className="flex items-center gap-3 bg-white rounded-lg shadow-sm border border-gray-200 p-1"><button onClick={() => handlePosQuantity(item, -1)} className="w-7 h-7 flex items-center justify-center font-bold text-gray-600 hover:bg-red-50 hover:text-red-600 rounded-md transition">-</button><span className="font-bold text-sm w-4 text-center">{item.quantity}</span><button onClick={() => handlePosQuantity(item, 1)} className="w-7 h-7 flex items-center justify-center font-bold text-gray-600 hover:bg-green-50 hover:text-green-600 rounded-md transition">+</button></div></div>)))}</div><div className="p-6 bg-gray-900 text-white rounded-b-3xl mt-auto shadow-inner"><select value={posOrderType} onChange={(e) => setPosOrderType(e.target.value)} className="w-full mb-4 bg-gray-800 border-none text-white text-sm font-bold rounded-xl py-3 px-4 outline-none appearance-none"><option value="TAKEAWAY">🛍️ Takeaway / Parcel</option><option value="DINE_IN">🍽️ Walk-In (No Table)</option></select><div className="flex justify-between text-sm text-gray-400 mb-1"><span>Subtotal</span><span>₹{posSubtotal.toFixed(2)}</span></div><div className="flex justify-between text-sm text-gray-400 mb-3 pb-3 border-b border-gray-700"><span>Taxes ({settingsForm.tax_percentage || 5}%)</span><span>₹{posTax.toFixed(2)}</span></div><div className="flex justify-between items-end mb-6"><span className="font-bold text-gray-300">Total</span><span className="text-3xl font-black text-green-400">₹{posGrandTotal.toFixed(2)}</span></div><div className="grid grid-cols-2 gap-3"><button onClick={() => handlePosCheckout('CASH')} disabled={posCart.length === 0 || isProcessing} className="bg-green-600 hover:bg-green-500 disabled:opacity-50 text-white font-bold py-3 rounded-xl transition flex items-center justify-center gap-2"><span>💵</span> Cash</button><button onClick={() => handlePosCheckout('ONLINE')} disabled={posCart.length === 0 || isProcessing} className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold py-3 rounded-xl transition flex items-center justify-center gap-2"><span>📱</span> Online</button></div></div></div>
            </div>
          )}

          {/* TAB 6: SETTINGS */}
          {activeTab === 'settings' && ( <div className="animate-in fade-in duration-300 max-w-2xl mx-auto mt-8"><h1 className="text-3xl font-bold text-gray-800 mb-8 flex items-center gap-3"><span className="text-4xl">🖨️</span> Hardware & Security</h1><form onSubmit={saveSettings} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 space-y-8"><div className="flex items-center justify-between p-6 bg-gray-50 rounded-xl border border-gray-200"><div><h3 className="font-bold text-lg text-gray-900">KOT Thermal Printing</h3><p className="text-sm text-gray-500">Enable automatic kitchen ticket printing.</p></div><button type="button" onClick={() => setSettingsForm({...settingsForm, kot_printing_enabled: !settingsForm.kot_printing_enabled})} className={`w-16 h-8 flex items-center rounded-full p-1 transition-colors duration-300 ${settingsForm.kot_printing_enabled ? 'bg-green-500' : 'bg-gray-400'}`}> <div className={`bg-white w-6 h-6 rounded-full shadow-md transform transition-transform duration-300 ${settingsForm.kot_printing_enabled ? 'translate-x-8' : 'translate-x-0'}`}></div> </button></div><div className="grid grid-cols-1 md:grid-cols-2 gap-6"><div><label className="block font-bold text-gray-700 mb-2">Global Tax Rate (%)</label><input type="number" step="0.01" required value={settingsForm.tax_percentage} onChange={(e) => setSettingsForm({...settingsForm, tax_percentage: e.target.value})} className="w-full px-4 py-3 rounded-xl bg-gray-50 border border-gray-200 focus:outline-none focus:border-blue-500 font-bold" /></div><div><label className="block font-bold text-gray-700 mb-2">Manager Invite Code</label><input type="text" required value={settingsForm.manager_invite_code} onChange={(e) => setSettingsForm({...settingsForm, manager_invite_code: e.target.value})} className="w-full px-4 py-3 rounded-xl bg-gray-50 border border-gray-200 focus:outline-none focus:border-blue-500 font-bold tracking-widest uppercase" /></div></div><button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black text-lg py-4 rounded-xl shadow-md transition active:scale-[0.98]">Save System Settings</button></form></div> )}
        </div>

        {/* 🍔 ADD/EDIT DISH MODAL */}
        {isAddModalOpen && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in duration-200">
              <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                <h2 className="text-xl font-black text-gray-800">{editItemId ? 'Edit Dish' : 'Add New Menu Item'}</h2>
                <button onClick={() => setIsAddModalOpen(false)} className="text-gray-400 hover:text-gray-800 font-bold text-xl">✕</button>
              </div>
              <form onSubmit={handleAddDish} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Dish Name</label>
                  <input type="text" required value={newItem.name} onChange={e => setNewItem({...newItem, name: e.target.value})} className="w-full border border-gray-300 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none" placeholder="e.g., Paneer Tikka" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">Price (₹)</label>
                    <input type="number" required value={newItem.price} onChange={e => setNewItem({...newItem, price: e.target.value})} className="w-full border border-gray-300 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none" placeholder="250" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">Category</label>
                    <select required value={newItem.category} onChange={e => setNewItem({...newItem, category: e.target.value})} className="w-full border border-gray-300 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none">
                      <option value="">Select...</option>
                      {dbCategories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Item Image {editItemId && '(Leave blank to keep current)'}</label>
                  <input type="file" accept="image/*" onChange={e => setNewItem({...newItem, image: e.target.files[0]})} className="w-full border border-gray-300 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none text-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Type</label>
                  <div className="flex gap-4">
                    <label className="flex items-center gap-2 cursor-pointer"><input type="radio" name="is_veg" checked={newItem.is_veg === true} onChange={() => setNewItem({...newItem, is_veg: true})} /> <span className="text-green-600 font-bold">Veg</span></label>
                    <label className="flex items-center gap-2 cursor-pointer"><input type="radio" name="is_veg" checked={newItem.is_veg === false} onChange={() => setNewItem({...newItem, is_veg: false})} /> <span className="text-red-600 font-bold">Non-Veg</span></label>
                  </div>
                </div>
                <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-3 rounded-lg shadow-md transition active:scale-[0.98] mt-4">Save Dish</button>
              </form>
            </div>
          </div>
        )}

        <CustomAlert isOpen={alert.isOpen} title={alert.title} message={alert.message} type={alert.type} onClose={() => setAlert({ ...alert, isOpen: false })} />
      </div>
    </>
  );
};

function SidebarBtn({ icon, label, active, onClick }) { return ( <button onClick={onClick} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold transition-colors ${active ? 'bg-blue-600 text-white shadow-md' : 'text-gray-400 hover:bg-gray-800 hover:text-white'}`}><span className="text-xl">{icon}</span><span>{label}</span></button> ); }
function StatCard({ title, value, color }) { const colorMap = { green: 'text-green-600 bg-green-100', blue: 'text-blue-600 bg-blue-100', purple: 'text-purple-600 bg-purple-100', orange: 'text-orange-600 bg-orange-100' }; return ( <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col items-center text-center"><h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">{title}</h3><span className={`text-3xl font-black px-4 py-1 rounded-lg ${colorMap[color]}`}>{value}</span></div> ); }

export default AdminPanel;