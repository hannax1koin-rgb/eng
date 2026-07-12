import React, { useState } from "react";
import { useSelector } from "react-redux";
import Forbidden from "../Forbidden/Forbidden";
import Button from "../../ui/Button/Button";

const STORAGE_KEY = "superAdminEditMode.config.v1";
const MODE_KEY = "superAdminEditMode.active.v1";

const ELEMENT_TYPES = ["button", "label", "input", "table", "table-cell", "card", "link", "report", "other"];
const EXPORT_FORMATS = ["none", "word", "excel", "pdf", "csv"];

const DEFAULT_FORM = {
  page: "",
  elementType: "button",
  elementKey: "",
  label: "",
  purpose: "",
  dataSource: "",
  dataPath: "",
  operations: "",
  exportFormat: "none",
  exportTemplate: "",
};

const buildId = () => `cfg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
const buildRuleKey = (rule) =>
  `${(rule.page || "").trim().toLowerCase()}::${(rule.elementType || "").trim().toLowerCase()}::${(rule.elementKey || "")
    .trim()
    .toLowerCase()}`;
const normalizeConfigs = (items) => {
  const map = new Map();

  (Array.isArray(items) ? items : []).forEach((item) => {
    const key = buildRuleKey(item);
    if (!key) return;

    const previous = map.get(key);
    const previousTime = previous?.updatedAt ? new Date(previous.updatedAt).getTime() : 0;
    const currentTime = item?.updatedAt ? new Date(item.updatedAt).getTime() : 0;

    if (!previous || currentTime >= previousTime) {
      map.set(key, item);
    }
  });

  return [...map.values()].sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
};

export default function SuperAdminEditMode() {
  const { user } = useSelector((state) => state.auth);

  const [isEditModeActive, setIsEditModeActive] = useState(localStorage.getItem(MODE_KEY) === "true");
  const [configs, setConfigs] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return normalizeConfigs(parsed);
    } catch {
      return [];
    }
  });
  const [form, setForm] = useState(DEFAULT_FORM);
  const [editingId, setEditingId] = useState(null);
  const [statusMessage, setStatusMessage] = useState("");

  if (user?.role !== "SUPER_ADMIN") {
    return <Forbidden />;
  }

  const persistConfigs = (nextConfigs) => {
    const normalized = normalizeConfigs(nextConfigs);
    setConfigs(normalized);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
  };

  const resetForm = () => {
    setForm(DEFAULT_FORM);
    setEditingId(null);
  };

  const submitForm = (event) => {
    event.preventDefault();
    const payload = { id: editingId || buildId(), ...form, updatedAt: new Date().toISOString() };
    const payloadRuleKey = buildRuleKey(payload);

    if (editingId) {
      persistConfigs(configs.map((item) => (item.id === editingId ? payload : item)));
      setStatusMessage("Rule updated successfully.");
    } else {
      const duplicateIndex = configs.findIndex((item) => buildRuleKey(item) === payloadRuleKey);

      if (duplicateIndex >= 0) {
        const next = [...configs];
        next[duplicateIndex] = { ...payload, id: next[duplicateIndex].id };
        persistConfigs(next);
        setStatusMessage("Existing rule for the same page/element was replaced.");
      } else {
        persistConfigs([payload, ...configs]);
        setStatusMessage("New rule added.");
      }
    }

    resetForm();
  };

  const toggleMode = () => {
    const next = !isEditModeActive;
    setIsEditModeActive(next);
    localStorage.setItem(MODE_KEY, String(next));
  };

  const startEdit = (item) => {
    setEditingId(item.id);
    setForm({
      page: item.page || "",
      elementType: item.elementType || "button",
      elementKey: item.elementKey || "",
      label: item.label || "",
      purpose: item.purpose || "",
      dataSource: item.dataSource || "",
      dataPath: item.dataPath || "",
      operations: item.operations || "",
      exportFormat: item.exportFormat || "none",
      exportTemplate: item.exportTemplate || "",
    });
  };

  const removeConfig = (id) => {
    persistConfigs(configs.filter((item) => item.id !== id));
    setStatusMessage("Rule deleted.");
    if (editingId === id) resetForm();
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold">Super Admin Edit Mode</h1>
        <p className="text-sm opacity-80">
          Configure what each UI field does, where its data comes from, optional mathematical operations,
          and editable export templates (Word/Excel/PDF/CSV).
        </p>
      </div>

      <div className="rounded-xl border border-base-300 p-4 bg-base-100">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h2 className="font-semibold">Mode Status</h2>
            <p className="text-sm opacity-80">
              {isEditModeActive
                ? "Enabled: super admins can maintain field behavior metadata."
                : "Disabled: metadata is preserved but edit mode is off."}
            </p>
          </div>
          <Button onClick={toggleMode}>{isEditModeActive ? "Disable Mode" : "Enable Mode"}</Button>
        </div>
      </div>

      <form onSubmit={submitForm} className="rounded-xl border border-base-300 p-4 bg-base-100 space-y-4">
        <h2 className="font-semibold">{editingId ? "Update Rule" : "Create Rule"}</h2>
        {statusMessage && (
          <p className="text-sm text-success">{statusMessage}</p>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input
            className="input input-bordered w-full"
            placeholder="Page/Feature (e.g. /projects)"
            value={form.page}
            onChange={(e) => setForm((prev) => ({ ...prev, page: e.target.value }))}
            required
          />
          <input
            className="input input-bordered w-full"
            placeholder="Element Key (stable id)"
            value={form.elementKey}
            onChange={(e) => setForm((prev) => ({ ...prev, elementKey: e.target.value }))}
            required
          />
          <select
            className="select select-bordered w-full"
            value={form.elementType}
            onChange={(e) => setForm((prev) => ({ ...prev, elementType: e.target.value }))}
          >
            {ELEMENT_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
          <input
            className="input input-bordered w-full"
            placeholder="Label"
            value={form.label}
            onChange={(e) => setForm((prev) => ({ ...prev, label: e.target.value }))}
          />
        </div>

        <textarea
          className="textarea textarea-bordered w-full min-h-20"
          placeholder="Purpose / behavior description"
          value={form.purpose}
          onChange={(e) => setForm((prev) => ({ ...prev, purpose: e.target.value }))}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input
            className="input input-bordered w-full"
            placeholder="Data source (API/service/table)"
            value={form.dataSource}
            onChange={(e) => setForm((prev) => ({ ...prev, dataSource: e.target.value }))}
          />
          <input
            className="input input-bordered w-full"
            placeholder="Data path (e.g. response.data.rows)"
            value={form.dataPath}
            onChange={(e) => setForm((prev) => ({ ...prev, dataPath: e.target.value }))}
          />
        </div>

        <textarea
          className="textarea textarea-bordered w-full min-h-20"
          placeholder="Math operations / transforms (e.g. total = price * qty; round(2))"
          value={form.operations}
          onChange={(e) => setForm((prev) => ({ ...prev, operations: e.target.value }))}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <select
            className="select select-bordered w-full"
            value={form.exportFormat}
            onChange={(e) => setForm((prev) => ({ ...prev, exportFormat: e.target.value }))}
          >
            {EXPORT_FORMATS.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
          <textarea
            className="textarea textarea-bordered w-full min-h-20"
            placeholder="Export template editor (layout + placeholders)"
            value={form.exportTemplate}
            onChange={(e) => setForm((prev) => ({ ...prev, exportTemplate: e.target.value }))}
          />
        </div>

        <div className="flex gap-2">
          <Button type="submit">{editingId ? "Save Changes" : "Add Rule"}</Button>
          {editingId && (
            <Button type="button" onClick={resetForm}>
              Cancel
            </Button>
          )}
        </div>
      </form>

      <div className="rounded-xl border border-base-300 p-4 bg-base-100">
        <h2 className="font-semibold mb-3">Configured Rules ({configs.length})</h2>
        <div className="overflow-auto">
          <table className="table table-zebra w-full text-sm">
            <thead>
              <tr>
                <th>Page</th>
                <th>Type</th>
                <th>Element</th>
                <th>Data Source</th>
                <th>Export</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {configs.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center opacity-60 py-6">
                    No rules yet.
                  </td>
                </tr>
              )}
              {configs.map((item) => (
                <tr key={item.id}>
                  <td>{item.page}</td>
                  <td>{item.elementType}</td>
                  <td>{item.elementKey}</td>
                  <td>{item.dataSource || "-"}</td>
                  <td>{item.exportFormat || "none"}</td>
                  <td className="flex gap-2">
                    <button className="btn btn-xs" onClick={() => startEdit(item)} type="button">
                      Edit
                    </button>
                    <button className="btn btn-xs btn-error text-white" onClick={() => removeConfig(item.id)} type="button">
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
