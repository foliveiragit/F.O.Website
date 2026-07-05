import { useState } from "react";
import { Plus, Pencil, Trash2, X, Check, Home } from "lucide-react";
import { store, newId } from "../data/store";
import type { Property } from "../data/types";
import { useTheme } from "./theme";
import ImageInput from "./ImageInput";

const EMPTY: Omit<Property, "id"> = { img: "", title: "", location: "", price: "", type: "", area: "", link: "", videoUrl: "" };

function Modal({
  title, data, onSave, onClose,
}: {
  title: string; data: Omit<Property, "id">;
  onSave: (d: Omit<Property, "id">) => void; onClose: () => void;
}) {
  const T = useTheme();
  const [form, setForm] = useState(data);
  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const inputStyle: React.CSSProperties = {
    width: "100%", padding: "11px 14px", borderRadius: 10, boxSizing: "border-box",
    background: T.raised, border: `1px solid ${T.border}`,
    color: T.text, fontSize: 13, fontFamily: "inherit", outline: "none",
  };

  return (
    <div
      className="p-0 md:p-4"
      style={{ position: "fixed", inset: 0, background: "oklch(0.1 0.01 250 / 0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, backdropFilter: "blur(4px)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="w-full md:w-[520px] min-h-full md:min-h-0 md:max-h-[90vh] overflow-y-auto rounded-none md:rounded-[18px]"
        style={{ background: T.surface, border: `1px solid ${T.border}`, padding: "32px 32px 28px", boxShadow: T.mode === "light" ? "0 16px 48px oklch(0.4 0.01 250 / 0.15)" : "none" }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <h2 style={{ fontFamily: '"Instrument Serif", serif', fontSize: 24, color: T.text, margin: 0 }}>{title}</h2>
          <button onClick={onClose} style={{ background: "none", border: 0, cursor: "pointer", color: T.faint, padding: 4 }}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); onSave(form); }} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <ImageInput label="Foto do imóvel" value={form.img} onChange={(v) => setForm((f) => ({ ...f, img: v }))} />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {([
              { key: "title" as const, label: "Título", required: true },
              { key: "type" as const, label: "Tipo (ex: Moradia)", required: true },
              { key: "price" as const, label: "Preço (ex: € 320.000)", required: true },
              { key: "area" as const, label: "Área (ex: 120m²)", required: true },
            ]).map(({ key, label, required }) => (
              <div key={key}>
                <label style={{ display: "block", fontSize: 10, letterSpacing: "0.24em", textTransform: "uppercase", color: T.faint, marginBottom: 6 }}>{label}</label>
                <input value={form[key]} onChange={set(key)} required={required} style={inputStyle}
                  onFocus={(e) => (e.currentTarget.style.borderColor = T.accent)}
                  onBlur={(e) => (e.currentTarget.style.borderColor = T.border)} />
              </div>
            ))}
          </div>

          <div>
            <label style={{ display: "block", fontSize: 10, letterSpacing: "0.24em", textTransform: "uppercase", color: T.faint, marginBottom: 6 }}>Localização</label>
            <input value={form.location} onChange={set("location")} required style={inputStyle} placeholder="ex: Foz do Douro, Porto"
              onFocus={(e) => (e.currentTarget.style.borderColor = T.accent)}
              onBlur={(e) => (e.currentTarget.style.borderColor = T.border)} />
          </div>

          <div>
            <label style={{ display: "block", fontSize: 10, letterSpacing: "0.24em", textTransform: "uppercase", color: T.faint, marginBottom: 6 }}>Link do imóvel (opcional)</label>
            <input value={form.link ?? ""} onChange={set("link")} placeholder="https://..."
              style={inputStyle}
              onFocus={(e) => (e.currentTarget.style.borderColor = T.accent)}
              onBlur={(e) => (e.currentTarget.style.borderColor = T.border)} />
          </div>

          <div>
            <label style={{ display: "block", fontSize: 10, letterSpacing: "0.24em", textTransform: "uppercase", color: T.faint, marginBottom: 6 }}>URL do vídeo (opcional, ex: YouTube)</label>
            <input value={form.videoUrl ?? ""} onChange={set("videoUrl")} placeholder="https://www.youtube.com/watch?v=..."
              style={inputStyle}
              onFocus={(e) => (e.currentTarget.style.borderColor = T.accent)}
              onBlur={(e) => (e.currentTarget.style.borderColor = T.border)} />
          </div>

          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 4 }}>
            <button type="button" onClick={onClose}
              style={{ padding: "10px 20px", borderRadius: 999, border: `1px solid ${T.border}`, background: "transparent", color: T.muted, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
              Cancelar
            </button>
            <button type="submit"
              style={{ padding: "10px 20px", borderRadius: 999, border: 0, background: `linear-gradient(135deg, ${T.accentDeep}, ${T.accent})`, color: "white", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", gap: 6 }}>
              <Check size={14} /> Guardar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Properties() {
  const T = useTheme();
  const [items, setItems] = useState<Property[]>(store.getProperties);
  const [modal, setModal] = useState<{ mode: "add" } | { mode: "edit"; item: Property } | null>(null);

  const persist = (next: Property[]) => { setItems(next); store.setProperties(next); };

  const handleSave = (data: Omit<Property, "id">) => {
    if (modal?.mode === "add") persist([...items, { id: newId(), ...data }]);
    else if (modal?.mode === "edit") persist(items.map((p) => (p.id === modal.item.id ? { ...modal.item, ...data } : p)));
    setModal(null);
  };

  const handleDelete = (id: string) => {
    if (confirm("Eliminar este imóvel?")) persist(items.filter((p) => p.id !== id));
  };

  return (
    <div>
      <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-3 md:gap-0 mb-8">
        <div>
          <h1 style={{ fontFamily: '"Instrument Serif", serif', fontSize: 36, color: T.text, marginBottom: 4, letterSpacing: "-0.02em" }}>Imóveis</h1>
          <p style={{ color: T.faint, fontSize: 13 }}>{items.length} imóve{items.length !== 1 ? "is" : "l"}</p>
        </div>
        <button onClick={() => setModal({ mode: "add" })}
          className="w-full md:w-auto justify-center"
          style={{ display: "flex", alignItems: "center", gap: 7, padding: "10px 18px", borderRadius: 999, border: 0, cursor: "pointer", fontFamily: "inherit", background: `linear-gradient(135deg, ${T.accentDeep}, ${T.accent})`, color: "white", fontSize: 13, fontWeight: 600 }}>
          <Plus size={14} /> Adicionar
        </button>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {items.map((p) => (
          <div key={p.id} className="flex flex-col md:flex-row items-start md:items-center gap-4" style={{ padding: "16px 24px", background: T.surface, borderRadius: 14, border: `1px solid ${T.border}`, boxShadow: T.shadow }}>
            {p.img ? (
              <img src={p.img} alt={p.title} style={{ width: 72, height: 56, borderRadius: 8, objectFit: "cover", flexShrink: 0, border: `1px solid ${T.border}` }} />
            ) : (
              <div style={{ width: 72, height: 56, borderRadius: 8, flexShrink: 0, background: T.raised, border: `1px solid ${T.border}`, display: "flex", alignItems: "center", justifyContent: "center", color: T.faint }}>
                <Home size={18} />
              </div>
            )}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4, flexWrap: "wrap" }}>
                <span style={{ fontSize: 14, fontWeight: 500, color: T.text }}>{p.title}</span>
                <span style={{ fontSize: 11, color: T.faint, letterSpacing: "0.06em" }}>{p.type} · {p.area}</span>
              </div>
              <p style={{ fontSize: 13, color: T.muted, lineHeight: 1.5, margin: 0 }}>{p.location} — {p.price}</p>
            </div>
            <div className="w-full md:w-auto justify-end" style={{ display: "flex", gap: 6, flexShrink: 0 }}>
              <button onClick={() => setModal({ mode: "edit", item: p })}
                style={{ padding: 8, borderRadius: 8, border: `1px solid ${T.border}`, background: "transparent", cursor: "pointer", color: T.muted }} title="Editar">
                <Pencil size={14} />
              </button>
              <button onClick={() => handleDelete(p.id)}
                style={{ padding: 8, borderRadius: 8, border: `1px solid ${T.border}`, background: "transparent", cursor: "pointer", color: T.muted }} title="Eliminar"
                onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = T.danger; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = T.muted; }}>
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {modal && (
        <Modal
          title={modal.mode === "add" ? "Novo imóvel" : "Editar imóvel"}
          data={modal.mode === "edit" ? { img: modal.item.img, title: modal.item.title, location: modal.item.location, price: modal.item.price, type: modal.item.type, area: modal.item.area, link: modal.item.link ?? "", videoUrl: modal.item.videoUrl ?? "" } : EMPTY}
          onSave={handleSave} onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}
