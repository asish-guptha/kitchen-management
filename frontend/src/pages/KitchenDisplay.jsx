import React, { useState, useEffect } from 'react';
import axios from 'axios';
import CustomAlert from '../components/CustomAlert';

const KitchenDisplay = () => {
  const [orderItems, setOrderItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [tables, setTables] = useState([]);
  const [settings, setSettings] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [alert, setAlert] = useState({ isOpen: false, title: '', message: '', type: 'info' });

  const fetchKitchenData = async () => {
    try {
      const [itemsRes, ordersRes, tablesRes, settingsRes] = await Promise.all([
        axios.get('http://127.0.0.1:8000/api/order-items/'),
        axios.get('http://127.0.0.1:8000/api/orders/'),
        axios.get('http://127.0.0.1:8000/api/tables/'),
        axios.get('http://127.0.0.1:8000/api/settings/')
      ]);

      // 🚀 GHOST ITEM FIX: Find only Active/Billed orders
      const activeOrders = ordersRes.data.filter(o => o.status === 'ACTIVE' || o.status === 'BILLED');
      const activeOrderIds = activeOrders.map(o => o.id);

      // 🚀 Only show items that are currently active AND belong to an active order
      const activeItems = itemsRes.data.filter(item => 
        ['RECEIVED', 'PREPARING', 'READY'].includes(item.status) &&
        activeOrderIds.includes(item.order)
      );
      
      setOrderItems(activeItems);
      setOrders(ordersRes.data);
      setTables(tablesRes.data);
      if (settingsRes.data.length > 0) setSettings(settingsRes.data[0]);
      
      setIsLoading(false);
    } catch (error) {
      console.error("Error fetching kitchen data:", error);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchKitchenData();
    const interval = setInterval(fetchKitchenData, 5000);
    return () => clearInterval(interval);
  }, []);

  const printKOT = (item, order, table) => {
    if (!settings?.kot_printing_enabled) return;
    const location = table ? `Table ${table.table_number}` : 'TAKEAWAY';
    const printContent = `
      <div style="font-family: monospace; width: 80mm; padding: 10px; color: black; background: white;">
        <h2 style="text-align: center; margin: 0; font-size: 24px;">KOT TICKET</h2>
        <p style="text-align: center; margin: 5px 0; border-bottom: 2px dashed black; padding-bottom: 10px;">
          <strong>${location}</strong><br/>Ticket: #${order.id}<br/>Time: ${new Date().toLocaleTimeString()}
        </p>
        <h1 style="font-size: 28px; margin: 15px 0;">${item.quantity}x ${item.menu_item_name}</h1>
        <p style="text-align: center; border-top: 2px dashed black; padding-top: 10px; margin-top: 20px;">Darshana's Kitchen KDS</p>
      </div>
    `;
    const printWindow = window.open('', '_blank', 'width=400,height=600');
    printWindow.document.write(printContent); printWindow.document.close(); printWindow.focus();
    setTimeout(() => { printWindow.print(); printWindow.close(); }, 250);
  };

  const testPrinter = () => {
    const printContent = `
      <div style="font-family: monospace; width: 80mm; padding: 10px; text-align: center; color: black; background: white;">
        <h2>🖨️ PRINTER TEST</h2><p>Darshana's Kitchen</p><p>Printer is working perfectly!</p><p>${new Date().toLocaleString()}</p>
      </div>
    `;
    const printWindow = window.open('', '_blank', 'width=400,height=600');
    printWindow.document.write(printContent); printWindow.document.close(); printWindow.focus();
    setTimeout(() => { printWindow.print(); printWindow.close(); }, 250);
  };

  const updateItemStatus = async (item, newStatus) => {
    setOrderItems(prev => prev.map(i => i.id === item.id ? { ...i, status: newStatus } : i));
    try {
      await axios.patch(`http://127.0.0.1:8000/api/order-items/${item.id}/`, { status: newStatus });
      if (newStatus === 'PREPARING' && settings?.kot_printing_enabled) {
        const order = orders.find(o => o.id === item.order);
        const table = order ? tables.find(t => t.id === order.table) : null;
        printKOT(item, order, table);
      }
    } catch (error) { fetchKitchenData(); }
  };

  const getTableInfo = (orderId) => {
    const order = orders.find(o => o.id === orderId);
    if (!order) return { text: 'Unknown', bg: 'bg-gray-600' };
    if (order.order_type === 'TAKEAWAY') return { text: 'TAKEAWAY', bg: 'bg-purple-600' };
    const table = tables.find(t => t.id === order.table);
    return table ? { text: `T-${table.table_number}`, bg: 'bg-blue-600' } : { text: 'TAKEAWAY', bg: 'bg-purple-600' };
  };

  if (isLoading) return (
    <div className="min-h-[calc(100vh-64px)] bg-gray-900 p-6 font-sans">
      <div className="flex justify-between items-center mb-8"><div className="h-10 w-64 bg-gray-800 rounded-lg animate-pulse"></div></div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6"><div className="h-[75vh] bg-gray-800/50 rounded-2xl animate-pulse"></div></div>
    </div>
  );

  const newItems = orderItems.filter(item => item.status === 'RECEIVED');
  const cookingItems = orderItems.filter(item => item.status === 'PREPARING');
  const readyItems = orderItems.filter(item => item.status === 'READY');

  return (
    // 🚀 CSS OVERFLOW FIX: Removed arbitrary heights from container, letting it fill naturally
    <div className="min-h-[calc(100vh-64px)] bg-gray-900 text-gray-100 p-4 md:p-8 font-sans flex flex-col">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4 border-b border-gray-800 pb-4 shrink-0">
        <div>
          <h1 className="text-3xl font-black text-white flex items-center gap-3 tracking-wide">👨‍🍳 KITCHEN DISPLAY</h1>
          <div className="flex items-center gap-3 mt-2">
            <span className="flex items-center gap-1 text-sm font-bold text-gray-400"><span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span> Live Sync</span>
            <span className={`px-2 py-0.5 rounded text-xs font-bold ${settings?.kot_printing_enabled ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>KOT {settings?.kot_printing_enabled ? 'ON' : 'OFF'}</span>
          </div>
        </div>
        {settings?.kot_printing_enabled && <button onClick={testPrinter} className="bg-gray-800 hover:bg-gray-700 text-white px-5 py-2.5 rounded-xl transition border border-gray-700 shadow-sm font-bold">🖨️ Test Printer</button>}
      </div>

      {/* 🚀 CSS OVERFLOW FIX: Added min-h-0 and strict height calculation */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 flex-1 h-[calc(100vh-160px)] min-h-0">
        
        {/* Column 1 */}
        <div className="bg-gray-800/40 rounded-3xl p-4 border border-gray-800 flex flex-col h-full min-h-0">
          <h2 className="text-xl font-black text-white mb-4 flex justify-between items-center shrink-0">
            <span className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-yellow-500"></span> New Orders</span>
            <span className="bg-gray-800 text-gray-400 px-3 py-1 rounded-full text-sm">{newItems.length}</span>
          </h2>
          <div className="flex-1 overflow-y-auto space-y-4 pr-2 scrollbar-hide">
            {newItems.map(item => {
              const tableInfo = getTableInfo(item.order);
              return (
                <div key={item.id} className="bg-gray-800 border-l-4 border-yellow-500 p-4 rounded-2xl shadow-lg hover:bg-gray-750 transition">
                  <div className="flex justify-between items-start mb-3"><span className={`px-2 py-1 rounded text-xs font-black text-white ${tableInfo.bg}`}>{tableInfo.text}</span><span className="text-gray-500 text-xs font-bold">Ticket #{item.order}</span></div>
                  <h3 className="text-xl font-black text-white mb-4 leading-tight"><span className="text-yellow-500 mr-2">{item.quantity}x</span> {item.menu_item_name}</h3>
                  <button onClick={() => updateItemStatus(item, 'PREPARING')} className="w-full bg-yellow-500 hover:bg-yellow-400 text-gray-900 font-black py-3 rounded-xl transition active:scale-95 shadow-md">🔥 Start Cooking</button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Column 2 */}
        <div className="bg-gray-800/40 rounded-3xl p-4 border border-gray-800 flex flex-col h-full min-h-0">
          <h2 className="text-xl font-black text-white mb-4 flex justify-between items-center shrink-0">
            <span className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-blue-500"></span> Cooking</span>
            <span className="bg-gray-800 text-gray-400 px-3 py-1 rounded-full text-sm">{cookingItems.length}</span>
          </h2>
          <div className="flex-1 overflow-y-auto space-y-4 pr-2 scrollbar-hide">
            {cookingItems.map(item => {
              const tableInfo = getTableInfo(item.order);
              return (
                <div key={item.id} className="bg-gray-800 border-l-4 border-blue-500 p-4 rounded-2xl shadow-lg hover:bg-gray-750 transition">
                  <div className="flex justify-between items-start mb-3"><span className={`px-2 py-1 rounded text-xs font-black text-white ${tableInfo.bg}`}>{tableInfo.text}</span><span className="text-gray-500 text-xs font-bold">Ticket #{item.order}</span></div>
                  <h3 className="text-xl font-black text-white mb-4 leading-tight"><span className="text-blue-400 mr-2">{item.quantity}x</span> {item.menu_item_name}</h3>
                  <button onClick={() => updateItemStatus(item, 'READY')} className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black py-3 rounded-xl transition active:scale-95 shadow-md">✅ Mark as Ready</button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Column 3 */}
        <div className="bg-gray-800/40 rounded-3xl p-4 border border-gray-800 flex flex-col h-full min-h-0 opacity-80">
          <h2 className="text-xl font-black text-white mb-4 flex justify-between items-center shrink-0">
            <span className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-green-500"></span> Ready for Pickup</span>
            <span className="bg-gray-800 text-gray-400 px-3 py-1 rounded-full text-sm">{readyItems.length}</span>
          </h2>
          <div className="flex-1 overflow-y-auto space-y-4 pr-2 scrollbar-hide">
            {readyItems.map(item => {
              const tableInfo = getTableInfo(item.order);
              return (
                <div key={item.id} className="bg-gray-800 border-l-4 border-green-500 p-4 rounded-2xl shadow-sm">
                  <div className="flex justify-between items-start mb-2"><span className={`px-2 py-1 rounded text-xs font-black text-white ${tableInfo.bg}`}>{tableInfo.text}</span></div>
                  <h3 className="text-lg font-black text-gray-300 leading-tight flex items-center gap-2"><span className="text-green-500">✔️</span><span className="text-gray-400">{item.quantity}x</span> {item.menu_item_name}</h3>
                </div>
              );
            })}
          </div>
        </div>

      </div>
      <CustomAlert isOpen={alert.isOpen} title={alert.title} message={alert.message} type={alert.type} onClose={() => setAlert({ ...alert, isOpen: false })} />
    </div>
  );
};

export default KitchenDisplay;