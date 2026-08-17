window.__ModuleLoader__.load({
  id: "dsh-memory",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
    var React = require("react");

    var STYLE_ID = "dsh-memory/style.css";
    var CATEGORY_COLORS = {
      profile: "#5B7DB1",
      work: "#C98A2B",
      tech: "#2B9A6E",
      projects: "#7A5BB0",
      env: "#B15B8A",
      comm: "#3E8FB1",
      misc: "#757575"
    };

    // Module-level edit store shared by the settings page and the overlay modal.
    var editStore = { value: null, seq: 0, listeners: new Set() };
    var catCache = [];

    function emitEdit() {
      editStore.listeners.forEach(function (fn) { fn(); });
    }
    function useEditStore() {
      var state = React.useState({ value: editStore.value, seq: editStore.seq });
      React.useEffect(function () {
        function onChange() { state[1]({ value: editStore.value, seq: editStore.seq }); }
        editStore.listeners.add(onChange);
        return function () { editStore.listeners.delete(onChange); };
      }, []);
      return state[0];
    }
    function openEdit(entry) { editStore.value = entry; emitEdit(); }
    function closeEdit() { editStore.value = null; emitEdit(); }
    function commitEdit() { editStore.seq += 1; editStore.value = null; emitEdit(); }

    function injectCss() {
      if (typeof document === "undefined") return;
      if (document.getElementById(STYLE_ID)) return;
      var tag = document.createElement("style");
      tag.id = STYLE_ID;
      tag.textContent = [
        ".dsh-memory-page{box-sizing:border-box;padding:6px 2px;max-width:760px;color-scheme:light dark}",
        ".dsh-memory-page h2{margin:0 0 6px;font-size:15px;font-weight:600;color:var(--dsw-alias-label-primary,inherit)}",
        ".dsh-memory-page .dm-hint{font-size:12px;line-height:1.6;color:var(--dsw-alias-label-tertiary,inherit);margin:0 0 16px}",
        ".dsh-memory-error{border:1px solid var(--dsw-alias-border-l2-darkmode-thin,rgba(127,127,127,.22));background:var(--dsw-alias-interactive-bg-hover-danger,rgba(216,97,97,.14));color:var(--dsw-alias-state-error-primary,#d86161);border-radius:8px;padding:7px 10px;font-size:13px;margin-bottom:12px}",
        ".dm-add{border:1px solid var(--dsw-alias-border-l2-darkmode-thin,rgba(127,127,127,.22));background:var(--dsw-alias-surface-2,rgba(127,127,127,.06));border-radius:10px;padding:12px;margin-bottom:18px;display:flex;flex-direction:column;gap:10px;color-scheme:light dark}",
        ".dm-add-row{display:flex;gap:8px;align-items:center;justify-content:space-between}",
        ".dm-add textarea{width:100%;min-height:64px;resize:vertical;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2-darkmode-thin,rgba(127,127,127,.22));background:var(--dsw-specific-input-major,var(--dsw-alias-surface-2,rgba(127,127,127,.08)));color:var(--dsw-alias-label-primary,inherit);border-radius:8px;padding:8px 10px;font-size:13px;font-family:inherit;outline:none}",
        ".dm-add textarea:focus{border-color:var(--dsw-alias-brand-primary,#4b6bff)}",
        ".dm-select{appearance:none;-webkit-appearance:none;border:1px solid var(--dsw-alias-border-l2-darkmode-thin,rgba(127,127,127,.22));background:var(--dsw-specific-input-major,var(--dsw-alias-surface-2,rgba(127,127,127,.08)));color:var(--dsw-alias-label-primary,inherit);border-radius:8px;padding:6px 28px 6px 10px;font-size:13px;font-family:inherit;cursor:pointer;outline:none;background-image:linear-gradient(45deg,transparent 50%,var(--dsw-alias-label-tertiary,#999) 50%),linear-gradient(135deg,var(--dsw-alias-label-tertiary,#999) 50%,transparent 50%);background-position:calc(100% - 15px) 55%,calc(100% - 10px) 55%;background-size:5px 5px;background-repeat:no-repeat}",
        ".dm-select:focus{border-color:var(--dsw-alias-brand-primary,#4b6bff)}",
        ".dm-btn{border:1px solid var(--dsw-alias-border-l2-darkmode-thin,rgba(127,127,127,.22));background:var(--dsw-alias-surface-2,rgba(127,127,127,.08));color:var(--dsw-alias-label-primary,inherit);border-radius:8px;padding:6px 12px;font-size:13px;cursor:pointer;font-family:inherit}",
        ".dm-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12))}",
        ".dm-btn.primary{background:var(--dsw-alias-brand-primary,#4b6bff);border-color:transparent;color:#fff;font-weight:500}",
        ".dm-btn.primary:hover:not(:disabled){opacity:.9}",
        ".dm-btn:disabled{opacity:.5;cursor:default}",
        ".dm-group{margin-bottom:16px}",
        ".dm-group-title{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary,inherit);margin:0 0 8px}",
        ".dm-group-title .dot{width:8px;height:8px;border-radius:50%;flex:none}",
        ".dm-group-title .count{font-weight:400;color:var(--dsw-alias-label-tertiary,inherit)}",
        ".dm-item{border:1px solid var(--dsw-alias-border-l2-darkmode-thin,rgba(127,127,127,.22));background:var(--dsw-alias-surface-2,rgba(127,127,127,.04));border-radius:10px;padding:10px 12px;margin-bottom:8px;display:flex;flex-direction:column;gap:8px}",
        ".dm-item .dm-content{font-size:13px;line-height:1.6;color:var(--dsw-alias-label-primary,inherit);white-space:pre-wrap;word-break:break-word}",
        ".dm-item .dm-meta{font-size:11px;color:var(--dsw-alias-label-tertiary,inherit)}",
        ".dm-item .dm-actions{display:flex;gap:8px}",
        ".dm-empty{font-size:13px;color:var(--dsw-alias-label-tertiary,inherit);padding:10px 0}",
        ".dm-tabs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:16px}",
        ".dm-tab{border:1px solid var(--dsw-alias-border-l2-darkmode-thin,rgba(127,127,127,.22));background:var(--dsw-alias-surface-2,rgba(127,127,127,.08));color:var(--dsw-alias-label-secondary,inherit);border-radius:999px;padding:5px 12px;font-size:13px;cursor:pointer;font-family:inherit}",
        ".dm-tab:hover:not(.active){background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12))}",
        ".dm-tab.active{background:var(--dsw-alias-brand-primary,#4b6bff);border-color:transparent;color:#fff;font-weight:500}",
        ".dm-tab .cnt{opacity:.75;margin-left:4px;font-size:11px}",
        ".dm-backdrop{position:fixed;inset:0;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;z-index:2000;pointer-events:auto}",
        ".dm-dialog{width:min(480px,calc(100vw - 48px));background:var(--dsw-alias-surface-2,#1e1e1e);border:1px solid var(--dsw-alias-border-l2-darkmode-thin,rgba(127,127,127,.22));border-radius:12px;box-shadow:var(--dsw-shadow-lv3,0 8px 28px rgba(0,0,0,.35));padding:16px;display:flex;flex-direction:column;gap:12px;pointer-events:auto;color-scheme:light dark}",
        ".dm-dialog h3{margin:0;font-size:14px;font-weight:600;color:var(--dsw-alias-label-primary,inherit)}",
        ".dm-dialog-row{display:flex;gap:8px;align-items:center;justify-content:space-between}",
        ".dm-dialog textarea{width:100%;min-height:96px;resize:vertical;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2-darkmode-thin,rgba(127,127,127,.22));background:var(--dsw-specific-input-major,var(--dsw-alias-surface-2,rgba(127,127,127,.08)));color:var(--dsw-alias-label-primary,inherit);border-radius:8px;padding:8px 10px;font-size:13px;font-family:inherit;outline:none}",
        ".dm-dialog textarea:focus{border-color:var(--dsw-alias-brand-primary,#4b6bff)}",
        ".dm-dialog .dm-actions{display:flex;justify-content:flex-end;gap:8px}",
        ".dm-dialog .dm-meta{font-size:11px;color:var(--dsw-alias-label-tertiary,inherit)}"
      ].join("\n");
      document.head.appendChild(tag);
    }

    async function api(path, body) {
      var res = await fetch(path, body
        ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }
        : undefined);
      var data = {};
      try { data = await res.json(); } catch (e) {}
      if (!res.ok) throw new Error(data.error || ("HTTP " + res.status));
      return data;
    }

    function formatTime(ts) {
      try { return new Date(ts).toLocaleString(); } catch (e) { return ""; }
    }

    function catLabel(id) {
      for (var i = 0; i < catCache.length; i++) if (catCache[i].id === id) return catCache[i].label;
      return id;
    }
    function catColor(id) { return CATEGORY_COLORS[id] || "#757575"; }

    function CategorySelect(props) {
      var cats = props.cats || catCache;
      return React.createElement("select", {
        className: "dm-select",
        value: props.value,
        onChange: props.onChange
      }, cats.map(function (c) {
        return React.createElement("option", { key: c.id, value: c.id }, c.label);
      }));
    }

    function MemoryPage() {
      var entriesState = React.useState([]);
      var entries = entriesState[0], setEntries = entriesState[1];
      var catsState = React.useState([]);
      var cats = catsState[0], setCats = catsState[1];
      var errState = React.useState("");
      var err = errState[0], setErr = errState[1];
      var busyState = React.useState(false);
      var busy = busyState[0], setBusy = busyState[1];
      var newCatState = React.useState("profile");
      var newCat = newCatState[0], setNewCat = newCatState[1];
      var newContentState = React.useState("");
      var newContent = newContentState[0], setNewContent = newContentState[1];
      var activeCatState = React.useState("");
      var activeCat = activeCatState[0], setActiveCat = activeCatState[1];
      var store = useEditStore();

      React.useEffect(function () {
        var alive = true;
        api("/api/dsh-memory/list").then(function (data) {
          if (!alive) return;
          setEntries(data.entries || []);
          setCats(data.categories || []);
          catCache = data.categories || [];
        }).catch(function (e) { if (alive) setErr(String(e.message || e)); });
        return function () { alive = false; };
      }, []);

      // Refresh after the edit modal commits.
      React.useEffect(function () {
        if (store.seq === 0) return;
        var alive = true;
        api("/api/dsh-memory/list").then(function (data) {
          if (!alive) return;
          setEntries(data.entries || []);
          setCats(data.categories || []);
          catCache = data.categories || [];
        }).catch(function (e) { if (alive) setErr(String(e.message || e)); });
        return function () { alive = false; };
      }, [store.seq]);

      function handleAdd() {
        if (busy || !newContent.trim()) return;
        setBusy(true);
        setErr("");
        api("/api/dsh-memory/add", { category: newCat, content: newContent.trim() })
          .then(function () { setNewContent(""); return api("/api/dsh-memory/list"); })
          .then(function (data) { setEntries(data.entries || []); setCats(data.categories || []); catCache = data.categories || []; })
          .catch(function (e) { setErr(String(e.message || e)); })
          .then(function () { setBusy(false); });
      }

      function handleDelete(id) {
        if (busy) return;
        setBusy(true);
        setErr("");
        api("/api/dsh-memory/delete", { id: id })
          .then(function () { return api("/api/dsh-memory/list"); })
          .then(function (data) { setEntries(data.entries || []); setCats(data.categories || []); catCache = data.categories || []; })
          .catch(function (e) { setErr(String(e.message || e)); })
          .then(function () { setBusy(false); });
      }

      var groups = cats.map(function (c) {
        return { cat: c, items: entries.filter(function (e) { return e.category === c.id; }) };
      });
      var active = activeCat;
      if (!cats.some(function (c) { return c.id === active; })) {
        var firstGroup = null;
        for (var gi = 0; gi < groups.length; gi++) {
          if (groups[gi].items.length > 0) { firstGroup = groups[gi]; break; }
        }
        active = firstGroup ? firstGroup.cat.id : (cats.length ? cats[0].id : "");
      }
      var activeGroup = null;
      for (var gi2 = 0; gi2 < groups.length; gi2++) {
        if (groups[gi2].cat.id === active) { activeGroup = groups[gi2]; break; }
      }

      return React.createElement("div", { className: "dsh-memory-page" },
        React.createElement("h2", null, "记忆管理"),
        React.createElement("p", { className: "dm-hint" },
          "跨会话持久记忆：模型在对话中自动把稳定信息按分类写入；新会话开始时摘要会自动注入。可在此查看、编辑、删除或手动新增。"),
        err ? React.createElement("div", { className: "dsh-memory-error" }, err) : null,
        React.createElement("div", { className: "dm-add" },
          React.createElement("textarea",
            { placeholder: "输入要记住的内容…（模型也会自动写入）", value: newContent, onChange: function (e) { setNewContent(e.target.value); } }),
          React.createElement("div", { className: "dm-add-row" },
            React.createElement(CategorySelect, { value: newCat, onChange: function (e) { setNewCat(e.target.value); } }),
            React.createElement("button", { className: "dm-btn primary", disabled: busy || !newContent.trim(), onClick: handleAdd },
              "新增记忆"))),
        React.createElement("div", { className: "dm-tabs" },
          cats.map(function (c) {
            var cnt = 0;
            for (var ci = 0; ci < groups.length; ci++) if (groups[ci].cat.id === c.id) cnt = groups[ci].items.length;
            return React.createElement("button", {
              key: c.id,
              className: "dm-tab" + (c.id === active ? " active" : ""),
              onClick: function () { setActiveCat(c.id); }
            }, c.label, React.createElement("span", { className: "cnt" }, cnt));
          })),
        activeGroup
          ? React.createElement("div", { key: activeGroup.cat.id, className: "dm-group" },
              React.createElement("div", { className: "dm-group-title" },
                React.createElement("span", { className: "dot", style: { background: catColor(activeGroup.cat.id) } }),
                React.createElement("span", null, activeGroup.cat.label),
                React.createElement("span", { className: "count" }, activeGroup.items.length + " 条")),
              activeGroup.items.length === 0
                ? React.createElement("div", { className: "dm-empty" }, "（暂无）")
                : activeGroup.items.map(function (item) {
                    return React.createElement("div", { key: item.id, className: "dm-item" },
                      React.createElement("div", { className: "dm-content" }, item.content),
                      React.createElement("div", { className: "dm-meta" }, "更新于 " + formatTime(item.updatedAt)),
                      React.createElement("div", { className: "dm-actions" },
                        React.createElement("button", { className: "dm-btn", disabled: busy, onClick: function () { openEdit({ id: item.id, category: item.category, content: item.content }); } }, "编辑"),
                        React.createElement("button", { className: "dm-btn", disabled: busy, onClick: function () { handleDelete(item.id); } }, "删除")));
                  }))
          : null,
        React.createElement(MemoryEditModal, null));
    }

    function EditDialog(props) {
      var entry = props.entry;
      var catState = React.useState(entry.category);
      var cat = catState[0], setCat = catState[1];
      var contentState = React.useState(entry.content);
      var content = contentState[0], setContent = contentState[1];
      var busyState = React.useState(false);
      var busy = busyState[0], setBusy = busyState[1];
      var errState = React.useState("");
      var err = errState[0], setErr = errState[1];

      function save() {
        if (busy || !content.trim()) return;
        setBusy(true);
        setErr("");
        api("/api/dsh-memory/update", { id: entry.id, category: cat, content: content.trim() })
          .then(function () { commitEdit(); })
          .catch(function (e) { setErr(String(e.message || e)); setBusy(false); });
      }

      return React.createElement("div", { className: "dm-dialog", onClick: function (e) { e.stopPropagation(); } },
        React.createElement("h3", null, "编辑记忆"),
        err ? React.createElement("div", { className: "dsh-memory-error" }, err) : null,
        React.createElement("div", { className: "dm-dialog-row" },
          React.createElement(CategorySelect, { value: cat, onChange: function (e) { setCat(e.target.value); } }),
          React.createElement("span", { className: "dm-meta" }, "更新于 " + formatTime(entry.updatedAt))),
        React.createElement("textarea",
          { value: content, onChange: function (e) { setContent(e.target.value); } }),
        React.createElement("div", { className: "dm-actions" },
          React.createElement("button", { className: "dm-btn", disabled: busy, onClick: closeEdit }, "取消"),
          React.createElement("button", { className: "dm-btn primary", disabled: busy || !content.trim(), onClick: save }, "保存")));
    }

    function MemoryEditModal() {
      var store = useEditStore();
      var editing = store.value;
      if (!editing) return null;
      return React.createElement("div", { className: "dm-backdrop", onClick: closeEdit },
        React.createElement(EditDialog, { key: editing.id, entry: editing }));
    }

    exports.inject = ["slots"];
    exports.apply = function apply(ctx) {
      ctx.effect(function () {
        injectCss();
        return function () {
          var el = document.getElementById(STYLE_ID);
          if (el && el.parentNode) el.parentNode.removeChild(el);
        };
      });
      ctx.slots.inject("settings.section", function () {
        return ctx.slots.register(
          { name: "settings.section", id: "memory", order: 60, label: "记忆管理" },
          MemoryPage
        );
      });
    };
    return module.exports;
  }
});
