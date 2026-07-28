import React, { useState, useEffect } from "react";
import { addItem, fetchItems, updateItem, deleteItem, fetchSortedItems, fetchFilteredItems } from "./firestore-functions";
import "./App.css";

const FURNACE_DATA = {
  "Standard Unit": {
    cost: 2500,
    stock: 8,
    brand: "CozyHeat",
    size: "80,000 BTU",
    efficiency: "80% AFUE",
    serialPrefix: "SU"
  },
  "High-Efficiency Unit": {
    cost: 4200,
    stock: 3,
    brand: "CozyHeat Pro",
    size: "100,000 BTU",
    efficiency: "96% AFUE",
    serialPrefix: "HE"
  },
  "None - Maintenance Only": {
    cost: 0,
    stock: 999,
    brand: "—",
    size: "—",
    efficiency: "—",
    serialPrefix: "MX"
  }
};

const TRADE_IN_TABLE = {
  "0-5 years": 600,
  "6-10 years": 350,
  "11-15 years": 150,
  "15+ years": 50
};

const APPROVED_ZONES = ["Waterloo", "Kitchener", "Cambridge", "Guelph"];
const TAX_RATE = 0.13;

const generateSerialNumber = (prefix) => {
  const random = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${random}`;
};

const generateCustomerId = (name) => {
  const initials = name
    .trim()
    .split(" ")
    .map((n) => n[0]?.toUpperCase() || "")
    .join("")
    .slice(0, 3);
  const random = Math.floor(1000 + Math.random() * 9000);
  return `${initials}${random}`;
};

const App = () => {
  const [items, setItems] = useState([]);
  const [editItem, setEditItem] = useState(null);
  const [sortField, setSortField] = useState("customerName");
  const [filterField, setFilterField] = useState("status");
  const [filterValue, setFilterValue] = useState("");

  const emptyForm = {
    customerName: "",
    address: "",
    serviceZone: "Waterloo",
    phone: "",
    email: "",
    furnaceModel: "Standard Unit",
    smartThermostat: false,
    filterPlanActive: false,
    hasExistingFurnace: false,
    furnaceAge: "0-5 years",
    labourFee: "",
    depositPaid: false,
    balanceCharged: false,
    fieldWorker: "",
    appointmentDate: "",
    status: "Pending Deposit",
    customerSignature: ""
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

  const calculateTradeIn = (f) => {
    if (!f.hasExistingFurnace) return 0;
    return TRADE_IN_TABLE[f.furnaceAge] || 0;
  };

  const calculateTotal = (f) => {
    const base = FURNACE_DATA[f.furnaceModel]?.cost || 0;
    const thermostat = f.smartThermostat ? 250 : 0;
    const filterPlan = f.filterPlanActive ? 150 : 0;
    const tradeIn = calculateTradeIn(f);
    const labour = parseFloat(f.labourFee) || 0;

    const subtotal = base + thermostat + filterPlan + labour - tradeIn;
    const tax = subtotal * TAX_RATE;
    const total = subtotal + tax;

    return { subtotal, tax, total: total > 0 ? total : 0, tradeIn };
  };

  const isInZone = APPROVED_ZONES.includes(form.serviceZone);
  const isInStock = (FURNACE_DATA[form.furnaceModel]?.stock || 0) > 0;
  const isSigned =
    form.customerSignature.trim().toLowerCase() === form.customerName.trim().toLowerCase() &&
    form.customerSignature.trim().length > 0;

  const canSubmit = form.customerName.trim() && isInZone && isInStock && isSigned;

  const handleAdd = async () => {
    if (canSubmit) {
      const { total, tax, tradeIn } = calculateTotal(form);
      const furnaceInfo = FURNACE_DATA[form.furnaceModel];

      await addItem({
        ...form,
        customerId: generateCustomerId(form.customerName),
        serialNumber:
          form.furnaceModel !== "None - Maintenance Only"
            ? generateSerialNumber(furnaceInfo.serialPrefix)
            : "N/A",
        brand: furnaceInfo.brand,
        heatingSize: furnaceInfo.size,
        efficiencyTier: furnaceInfo.efficiency,
        tradeInValue: tradeIn.toFixed(2),
        taxAmount: tax.toFixed(2),
        totalPrice: total.toFixed(2),
        signedOn: new Date().toLocaleDateString()
      });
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

  const { subtotal, tax, total, tradeIn } = calculateTotal(form);
  const canAssignWorker = form.depositPaid;

  return (
    <div className="app-wrapper">
      <nav className="navbar">
        <div className="navbar-inner">
          <div className="brand">
            <span className="brand-icon">🔥</span>
            <span className="brand-name">Will's Furnace Solutions</span>
          </div>
          <div className="nav-links">
            <span className="nav-link active">Service Orders</span>
            <span className="nav-link">Manager View</span>
          </div>
        </div>
      </nav>

      <header className="hero">
        <h1>Home Heating, Handled.</h1>
        <p>Installation, replacement, and ongoing maintenance for homes and businesses.</p>
      </header>

      <div className="app">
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
              value={form.serviceZone}
              onChange={(e) => handleChange("serviceZone", e.target.value)}
            >
              <option value="Waterloo">Waterloo</option>
              <option value="Kitchener">Kitchener</option>
              <option value="Cambridge">Cambridge</option>
              <option value="Guelph">Guelph</option>
              <option value="Outside Service Area">Outside Service Area</option>
            </select>

            <select
              value={form.furnaceModel}
              onChange={(e) => handleChange("furnaceModel", e.target.value)}
            >
              {Object.entries(FURNACE_DATA).map(([name, data]) => (
                <option key={name} value={name} disabled={data.stock === 0}>
                  {name} {name !== "None - Maintenance Only" ? `($${data.cost}) — ${data.stock > 0 ? `${data.stock} in stock` : "Out of stock"}` : ""}
                </option>
              ))}
            </select>

            <input
              type="number"
              placeholder="Installation labour fee ($)"
              value={form.labourFee}
              onChange={(e) => handleChange("labourFee", e.target.value)}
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

            {/* Trade-in section */}
            <div className="trade-in-block">
              <label className="inline-check">
                <input
                  type="checkbox"
                  checked={form.hasExistingFurnace}
                  onChange={(e) => handleChange("hasExistingFurnace", e.target.checked)}
                />
                Customer has an existing furnace to trade in
              </label>
              {form.hasExistingFurnace && (
                <select
                  value={form.furnaceAge}
                  onChange={(e) => handleChange("furnaceAge", e.target.value)}
                >
                  <option value="0-5 years">0-5 years old (+$600 trade-in)</option>
                  <option value="6-10 years">6-10 years old (+$350 trade-in)</option>
                  <option value="11-15 years">11-15 years old (+$150 trade-in)</option>
                  <option value="15+ years">15+ years old (+$50 trade-in)</option>
                </select>
              )}
            </div>

            <div className="checkbox-row">
              <label>
                <input
                  type="checkbox"
                  checked={form.smartThermostat}
                  onChange={(e) => handleChange("smartThermostat", e.target.checked)}
                />
                Smart Thermostat (+$250)
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={form.filterPlanActive}
                  onChange={(e) => handleChange("filterPlanActive", e.target.checked)}
                />
                Filter Plan Active (+$150)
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
                  disabled={!form.depositPaid}
                />
                Balance Charged
              </label>
            </div>

            <div className="worker-field">
              <input
                type="text"
                placeholder={canAssignWorker ? "Field worker assigned" : "Requires deposit before assigning worker"}
                value={form.fieldWorker}
                onChange={(e) => handleChange("fieldWorker", e.target.value)}
                disabled={!canAssignWorker}
              />
              {!canAssignWorker && (
                <p className="warning-text">
                  A field worker cannot be booked until the deposit has been paid.
                </p>
              )}
            </div>

            <div className="worker-field">
              <label className="field-label">Appointment date (set by manager)</label>
              <input
                type="date"
                value={form.appointmentDate}
                onChange={(e) => handleChange("appointmentDate", e.target.value)}
                disabled={!canAssignWorker}
              />
            </div>

            <div className="worker-field">
              <label className="field-label">Customer signature (type full name to sign the agreement)</label>
              <input
                type="text"
                placeholder="Type your full name to sign"
                value={form.customerSignature}
                onChange={(e) => handleChange("customerSignature", e.target.value)}
              />
              {form.customerSignature && !isSigned && (
                <p className="warning-text">Signature must match the customer name exactly.</p>
              )}
            </div>
          </div>

          {!isInZone && (
            <div className="alert alert-error">
              This address is outside our approved service area. We currently only service Waterloo, Kitchener, Cambridge, and Guelph.
            </div>
          )}

          {!isInStock && (
            <div className="alert alert-error">
              {form.furnaceModel} is currently out of stock. Please select a different model.
            </div>
          )}

          <div className="price-breakdown">
            <span>Subtotal: ${subtotal.toFixed(2)}</span>
            <span>Trade-in: -${tradeIn.toFixed(2)}</span>
            <span>Tax (13%): ${tax.toFixed(2)}</span>
            <strong>Total: ${total.toFixed(2)}</strong>
          </div>

          <button
            className="btn-primary"
            onClick={handleAdd}
            disabled={!canSubmit}
          >
            Create & Sign Bill
          </button>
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
                <p><strong>Customer ID:</strong> {item.customerId}</p>
                <p><strong>Address:</strong> {item.address || "—"} ({item.serviceZone})</p>
                <p><strong>Phone:</strong> {item.phone || "—"} &nbsp; <strong>Email:</strong> {item.email || "—"}</p>
                <p><strong>Furnace:</strong> {item.furnaceModel}</p>
                <p><strong>Brand:</strong> {item.brand} &nbsp; <strong>Serial:</strong> {item.serialNumber}</p>
                <p><strong>Size:</strong> {item.heatingSize} &nbsp; <strong>Efficiency:</strong> {item.efficiencyTier}</p>
                <p><strong>Trade-in:</strong> ${item.tradeInValue} &nbsp; <strong>Labour:</strong> ${item.labourFee || 0}</p>
                <p><strong>Tax:</strong> ${item.taxAmount || "0.00"} &nbsp; <strong>Total:</strong> ${item.totalPrice || "0.00"}</p>
                <p><strong>Worker:</strong> {item.fieldWorker || "Unassigned"} &nbsp; <strong>Appointment:</strong> {item.appointmentDate || "Not scheduled"}</p>
                <p><strong>Signed by:</strong> {item.customerSignature} on {item.signedOn}</p>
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
    </div>
  );
};

export default App;