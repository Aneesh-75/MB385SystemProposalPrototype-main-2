import React, { useState, useEffect } from "react";
import { addItem, fetchItems, updateItem, deleteItem, fetchSortedItems, fetchFilteredItems } from "./firestore-functions";
import "./App.css";

const App = () => {
  const [items, setItems] = useState([]);
  const [editItem, setEditItem] = useState(null);
  const [sortField, setSortField] = useState("customerName");
  const [filterField, setFilterField] = useState("status");
  const [filterValue, setFilterValue] = useState("");

  const emptyForm = {
    customerName: "",
    address: "",
    phone: "",
    email: "",
    furnaceModel: "Standard Unit",
    smartThermostat: false,
    filterPlanActive: false,
    tradeInValue: "",
    totalPrice: "",
    depositPaid: false,
    balanceCharged: false,
    fieldWorker: "",
    status: "Pending Deposit"
  };

  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    loadItems();
  }, []);

  const loadItems = async () => {
    const fetchedItems = await fetchItems();
    setItems(fetchedItems);
  };

  const handleChange = (field, value) => {
    setForm({ ...form, [field]: value });
  };

  const handleAdd = async () => {
    if (form.customerName.trim()) {
      await addItem(form);
      setForm(emptyForm);
      await loadItems();
    }
  };

  const handleUpdateStatus = async (id, newStatus) => {
    setEditItem(null);
    await updateItem(id, { status: newStatus });
    await loadItems();
  };

  const handleDelete = async (id) => {
    await deleteItem(id);
    await loadItems();
  };

  const handleSort = async () => {
    const sortedItems = await fetchSortedItems(sortField);
    setItems(sortedItems);
  };

  const handleFilter = async () => {
    const filteredItems = await fetchFilteredItems(filterField, filterValue);
    setItems(filteredItems);
  };

  const statusColor = (status) => {
    switch (status) {
      case "Pending Deposit": return "#e0a800";
      case "Deposit Paid": return "#0d6efd";
      case "Scheduled": return "#6f42c1";
      case "Completed": return "#198754";
      default: return "#6c757d";
    }
  };

  return (
    <div className="app">
      <header className="header">
        <h1>Will's Furnace Solutions</h1>
        <p className="subtitle">Service Order & Bill Management</p>
      </header>

      <section className="card">
        <h2>New Service Order</h2>
        <div className="form-grid">
          <input
            type="text"
            placeholder="Customer name"
            value={form.customerName}
            onChange={(e) => handleChange("customerName", e.target.value)}
          />
          <input
            type="text"
            placeholder="Installation address"
            value={form.address}
            onChange={(e) => handleChange("address", e.target.value)}
          />
          <input
            type="text"
            placeholder="Phone number"
            value={form.phone}
            onChange={(e) => handleChange("phone", e.target.value)}
          />
          <input
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={(e) => handleChange("email", e.target.value)}
          />

          <select
            value={form.furnaceModel}
            onChange={(e) => handleChange("furnaceModel", e.target.value)}
          >
            <option value="Standard Unit">Standard Unit</option>
            <option value="High-Efficiency Unit">High-Efficiency Unit</option>
            <option value="None - Maintenance Only">None - Maintenance Only</option>
          </select>

          <input
            type="number"
            placeholder="Trade-in value ($)"
            value={form.tradeInValue}
            onChange={(e) => handleChange("tradeInValue", e.target.value)}
          />

          <input
            type="number"
            placeholder="Total price ($)"
            value={form.totalPrice}
            onChange={(e) => handleChange("totalPrice", e.target.value)}
          />

          <input
            type="text"
            placeholder="Field worker assigned"
            value={form.fieldWorker}
            onChange={(e) => handleChange("fieldWorker", e.target.value)}
          />

          <select
            value={form.status}
            onChange={(e) => handleChange("status", e.target.value)}
          >
            <option value="Pending Deposit">Pending Deposit</option>
            <option value="Deposit Paid">Deposit Paid</option>
            <option value="Scheduled">Scheduled</option>
            <option value="Completed">Completed</option>
          </select>

          <div className="checkbox-row">
            <label>
              <input
                type="checkbox"
                checked={form.smartThermostat}
                onChange={(e) => handleChange("smartThermostat", e.target.checked)}
              />
              Smart Thermostat
            </label>
            <label>
              <input
                type="checkbox"
                checked={form.filterPlanActive}
                onChange={(e) => handleChange("filterPlanActive", e.target.checked)}
              />
              Filter Plan Active
            </label>
            <label>
              <input
                type="checkbox"
                checked={form.depositPaid}
                onChange={(e) => handleChange("depositPaid", e.target.checked)}
              />
              Deposit Paid (PayPal)
            </label>
            <label>
              <input
                type="checkbox"
                checked={form.balanceCharged}
                onChange={(e) => handleChange("balanceCharged", e.target.checked)}
              />
              Balance Charged
            </label>
          </div>
        </div>
        <button className="btn-primary" onClick={handleAdd}>Create Bill</button>
      </section>

      <section className="card">
        <div className="controls-row">
          <div className="control-group">
            <label>Sort by</label>
            <select value={sortField} onChange={(e) => setSortField(e.target.value)}>
              <option value="customerName">Customer Name</option>
              <option value="status">Status</option>
              <option value="furnaceModel">Furnace Model</option>
            </select>
            <button className="btn-secondary" onClick={handleSort}>Sort</button>
          </div>

          <div className="control-group">
            <label>Filter by</label>
            <select value={filterField} onChange={(e) => setFilterField(e.target.value)}>
              <option value="status">Status</option>
              <option value="furnaceModel">Furnace Model</option>
              <option value="customerName">Customer Name</option>
            </select>
            <input
              type="text"
              placeholder="value..."
              value={filterValue}
              onChange={(e) => setFilterValue(e.target.value)}
            />
            <button className="btn-secondary" onClick={handleFilter}>Filter</button>
            <button className="btn-secondary" onClick={loadItems}>Reset</button>
          </div>
        </div>
      </section>

      <section className="bills-grid">
        {items.map((item) => (
          <div className="bill-card" key={item.id}>
            <div className="bill-card-header">
              <h3>{item.customerName}</h3>
              <span
                className="status-pill"
                style={{ backgroundColor: statusColor(item.status) }}
              >
                {editItem === item.id ? (
                  <select
                    defaultValue={item.status}
                    onBlur={(e) => handleUpdateStatus(item.id, e.target.value)}
                    autoFocus
                  >
                    <option value="Pending Deposit">Pending Deposit</option>
                    <option value="Deposit Paid">Deposit Paid</option>
                    <option value="Scheduled">Scheduled</option>
                    <option value="Completed">Completed</option>
                  </select>
                ) : (
                  item.status
                )}
              </span>
            </div>

            <div className="bill-card-body">
              <p><strong>Address:</strong> {item.address || "—"}</p>
              <p><strong>Phone:</strong> {item.phone || "—"} &nbsp; <strong>Email:</strong> {item.email || "—"}</p>
              <p><strong>Furnace:</strong> {item.furnaceModel}</p>
              <p><strong>Trade-in:</strong> ${item.tradeInValue || 0} &nbsp; <strong>Total:</strong> ${item.totalPrice || 0}</p>
              <p><strong>Worker:</strong> {item.fieldWorker || "Unassigned"}</p>
              <div className="tags">
                {item.smartThermostat && <span className="tag">Smart Thermostat</span>}
                {item.filterPlanActive && <span className="tag">Filter Plan</span>}
                {item.depositPaid && <span className="tag tag-green">Deposit Paid</span>}
                {item.balanceCharged && <span className="tag tag-green">Balance Charged</span>}
              </div>
            </div>

            <div className="bill-card-actions">
              <button className="btn-secondary" onClick={() => setEditItem(item.id)}>Edit Status</button>
              <button className="btn-danger" onClick={() => handleDelete(item.id)}>Delete</button>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
};

export default App;