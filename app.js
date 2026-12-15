const BRANCHES = ["Jakarta", "Cikampek", "Karawang", "Sipresso", "Bogor"];
const BRANCH_PASSWORDS = {
    "Jakarta": "1234",
    "Cikampek": "1234",
    "Karawang": "1234",
    "Sipresso": "1234",
    "Bogor": "1234"
};

function todayISO() { return new Date().toISOString().slice(0, 10); }
function currentMonthYM() { return new Date().toISOString().slice(0, 7); }
function nowShort() { return new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }); }
function esc(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function unitFromCategory(cat) {
    const m = String(cat).match(/\(([^)]+)\)/);
    return m ? m[1] : "unit";
}
function calcDiff(phys, sys) {
    return +(Number(phys || 0) - Number(sys || 0)).toFixed(2);
}

function makeDefaultItems(branch) {
    return [
        { id: "1", name: "Beras Pandan Wangi", category: "Bahan Utama (kg)", unit: "kg", systemStock: 25, physicalStock: 25, minStock: 10, lastNote: `Stok awal ${branch} (+25 kg)` },
        { id: "2", name: "Dada Ayam Fillet", category: "Bahan Utama (kg)", unit: "kg", systemStock: 8, physicalStock: 8, minStock: 10, lastNote: `Stok awal ${branch} (+8 kg)` },
        { id: "3", name: "Minyak Goreng", category: "Bahan Utama (liter)", unit: "liter", systemStock: 18, physicalStock: 18, minStock: 5, lastNote: `Stok awal ${branch} (+18 liter)` },
        { id: "4", name: "Bawang Merah Kupas", category: "Sayur & Buah (kg)", unit: "kg", systemStock: 4.5, physicalStock: 4.5, minStock: 3, lastNote: `Stok awal ${branch} (+4.5 kg)` },
        { id: "5", name: "Saus Tiram", category: "Bumbu & Saus (liter)", unit: "liter", systemStock: 3, physicalStock: 3, minStock: 2, lastNote: `Stok awal ${branch} (+3 liter)` },
        { id: "6", name: "Cup Minuman 16oz", category: "Kemasan (pcs)", unit: "pcs", systemStock: 120, physicalStock: 120, minStock: 150, lastNote: `Stok awal ${branch} (+120 pcs)` }
    ];
}

function makeDefaultMovements(branch) {
    const ym = currentMonthYM();
    const dt = `${ym}-02`;
    return [
        { id: "MV-IN-1", type: "IN", date: dt, month: ym, itemName: "Beras Pandan Wangi", category: "Bahan Utama (kg)", unit: "kg", qty: 25, beforeStock: 0, afterStock: 25, source: "Stok Masuk", note: `Stok awal ${branch}` },
        { id: "MV-IN-2", type: "IN", date: dt, month: ym, itemName: "Minyak Goreng", category: "Bahan Utama (liter)", unit: "liter", qty: 18, beforeStock: 0, afterStock: 18, source: "Stok Masuk", note: `Stok awal ${branch}` },
        { id: "MV-OUT-1", type: "OUT", date: dt, month: ym, itemName: "Beras Pandan Wangi", category: "Bahan Utama (kg)", unit: "kg", qty: 5, beforeStock: 30, afterStock: 25, source: "Pengiriman", note: `SJ-${branch.slice(0, 3).toUpperCase()}-001` }
    ];
}

function makeDefaultShipments(branch) {
    return [
        {
            id: "SHP-1001",
            noSurat: `SJ-${branch.slice(0, 3).toUpperCase()}-001`,
            date: todayISO(),
            destination: `Outlet ${branch}`,
            courier: "Kurir Internal",
            note: `Pengiriman awal cabang ${branch}`,
            status: "TERKIRIM",
            items: [{ itemId: "1", name: "Beras Pandan Wangi", unit: "kg", qty: 5 }]
        }
    ];
}

const KEY_SESSION = "fijis_bo_session_v9";
function branchItemsKey(b) { return `fijis_bo_items_v9_${b}`; }
function branchShipsKey(b) { return `fijis_bo_ships_v9_${b}`; }
function branchMovsKey(b) { return `fijis_bo_movs_v9_${b}`; }

let session = JSON.parse(localStorage.getItem(KEY_SESSION)) || null;
let items = [];
let shipments = [];
let movements = [];
let draftLines = [];
let selectedId = null;
let editingId = null;
let currentView = "dashboard";
let selectedCategory = "ALL";

const loginScreen = document.getElementById("loginScreen");
const appShell = document.getElementById("appShell");
const loginCabang = document.getElementById("loginCabang");
const loginUser = document.getElementById("loginUser");
const loginPass = document.getElementById("loginPass");
const outletSelector = document.getElementById("outletSelector");

const inpNama = document.getElementById("inpNama");
const inpQty = document.getElementById("inpQty");
const inpMinStok = document.getElementById("inpMinStok");
const inpTanggalMutasi = document.getElementById("inpTanggalMutasi");
const inpKategori = document.getElementById("inpKategori");
const inpCatatan = document.getElementById("inpCatatan");

const filterMonthIn = document.getElementById("filterMonthIn");
const filterMonthOut = document.getElementById("filterMonthOut");

const shipNoSurat = document.getElementById("shipNoSurat");
const shipTujuan = document.getElementById("shipTujuan");
const shipTanggal = document.getElementById("shipTanggal");
const shipKurir = document.getElementById("shipKurir");
const shipItemSelect = document.getElementById("shipItemSelect");
const shipItemQty = document.getElementById("shipItemQty");
const shipStockPreview = document.getElementById("shipStockPreview");
const shipDraftBody = document.getElementById("shipDraftBody");
const shipCatatan = document.getElementById("shipCatatan");

function loadBranchData(branch) {
    items = JSON.parse(localStorage.getItem(branchItemsKey(branch))) || makeDefaultItems(branch);
    shipments = JSON.parse(localStorage.getItem(branchShipsKey(branch))) || makeDefaultShipments(branch);
    movements = JSON.parse(localStorage.getItem(branchMovsKey(branch))) || makeDefaultMovements(branch);
    draftLines = [];
    selectedId = null;
    editingId = null;
}

function saveBranchData() {
    if (!session || !session.branch) return;
    localStorage.setItem(branchItemsKey(session.branch), JSON.stringify(items));
    localStorage.setItem(branchShipsKey(session.branch), JSON.stringify(shipments));
    localStorage.setItem(branchMovsKey(session.branch), JSON.stringify(movements));
}

function recordMovement({ type, dateStr, item, qty, beforeStock, afterStock, source, note }) {
    const d = dateStr && dateStr.length >= 10 ? dateStr : todayISO();
    movements.unshift({
        id: "MV-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
        type,
        date: d,
        month: d.slice(0, 7),
        itemName: item.name,
        category: item.category,
        unit: item.unit,
        qty: +Number(qty).toFixed(2),
        beforeStock: +Number(beforeStock).toFixed(2),
        afterStock: +Number(afterStock).toFixed(2),
        source: source || (type === "IN" ? "Stok Masuk" : "Stok Keluar"),
        note: note || "-"
    });
}

function enterApp() {
    loginScreen.classList.add("hidden");
    appShell.classList.remove("hidden");
    outletSelector.value = session.branch;
    document.getElementById("sidebarBranchBadge").textContent = `Cabang: ${session.branch}`;
    document.getElementById("sidebarSessionUser").textContent = `Petugas: ${session.user}`;
    loadBranchData(session.branch);
    if (!shipTanggal.value) shipTanggal.value = todayISO();
    if (!inpTanggalMutasi.value) inpTanggalMutasi.value = todayISO();
    if (!filterMonthIn.value) filterMonthIn.value = currentMonthYM();
    if (!filterMonthOut.value) filterMonthOut.value = currentMonthYM();
    persistAndRender(`Login berhasil ke cabang ${session.branch} sebagai ${session.user}.`);
    openView("dashboard");
}

function showLogin(prefBranch) {
    appShell.classList.add("hidden");
    loginScreen.classList.remove("hidden");
    if (prefBranch && BRANCHES.includes(prefBranch)) {
        loginCabang.value = prefBranch;
        if (!loginUser.value) loginUser.value = `staff.${prefBranch.toLowerCase().replace(/\s+/g, "")}`;
    }
}

document.querySelectorAll(".quick-branch-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        const b = btn.dataset.branch;
        loginCabang.value = b;
        loginUser.value = `staff.${b.toLowerCase()}`;
        loginPass.value = BRANCH_PASSWORDS[b] || "1234";
    });
});

document.getElementById("branchLoginForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const branch = loginCabang.value;
    const user = loginUser.value.trim();
    const pass = loginPass.value.trim();
    const expected = BRANCH_PASSWORDS[branch] || "1234";
    if (!user) return alert("Masukkan nama petugas.");
    if (pass !== expected) return alert(`PIN / Password salah untuk cabang ${branch}. Default: ${expected}`);

    session = { branch, user, loginAt: new Date().toISOString() };
    localStorage.setItem(KEY_SESSION, JSON.stringify(session));
    loginPass.value = "";
    enterApp();
});

outletSelector.addEventListener("change", () => {
    if (!session) return;
    session.branch = outletSelector.value;
    localStorage.setItem(KEY_SESSION, JSON.stringify(session));
    enterApp();
});

document.getElementById("btnLogout").addEventListener("click", () => {
    localStorage.removeItem(KEY_SESSION);
    const prevBranch = session ? session.branch : "Jakarta";
    session = null;
    showLogin(prevBranch);
});

function persistAndRender(msg) {
    saveBranchData();
    if (msg) document.getElementById("statusLogText").textContent = msg;
    refreshDatalist();
    refreshShipSelect();
    renderKPIs();
    renderTiles();
    renderInventoryTable();
    renderOpname();
    renderStockInReport();
    renderStockOutReport();
    renderDraftLines();
    renderShipmentReport();
}

function refreshDatalist() {
    document.getElementById("namaList").innerHTML = items.map(i => `<option value="${esc(i.name)}">${esc(i.category)}</option>`).join("");
}

function renderKPIs() {
    const total = items.length;
    const low = items.filter(i => Number(i.systemStock) <= Number(i.minStock)).length;
    const safe = total - low;
    const activeShips = shipments.filter(s => s.status !== "DIBATALKAN");
    const shippedUnits = activeShips.reduce((sum, s) => sum + (s.items || []).reduce((a, b) => a + Number(b.qty || 0), 0), 0);

    document.getElementById("kpiTotalItems").textContent = total;
    document.getElementById("kpiSafeItems").textContent = safe;
    document.getElementById("kpiLowItems").textContent = low;
    document.getElementById("kpiActiveShipments").textContent = activeShips.length;
    document.getElementById("kpiShippedUnits").textContent = +shippedUnits.toFixed(2);
}

function renderTiles() {
    const cats = ["ALL", ...Array.from(new Set(items.map(i => i.category)))];
    const chipBox = document.getElementById("categoryFilterChips");
    chipBox.innerHTML = cats.map(c => {
        const label = c === "ALL" ? "Semua" : c;
        return `<button type="button" class="bo-chip-btn ${selectedCategory === c ? "active" : ""}" data-cat="${esc(c)}">${esc(label)}</button>`;
    }).join("");

    chipBox.querySelectorAll(".bo-chip-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            selectedCategory = btn.dataset.cat;
            renderTiles();
        });
    });

    const q = (document.getElementById("globalSearch").value || "").toLowerCase().trim();
    const list = items.filter(i => {
        const matchCat = selectedCategory === "ALL" || i.category === selectedCategory;
        const matchLow = currentView !== "stok-menipis" || Number(i.systemStock) <= Number(i.minStock);
        const matchQ = !q || i.name.toLowerCase().includes(q) || i.category.toLowerCase().includes(q);
        return matchCat && matchLow && matchQ;
    });

    const grid = document.getElementById("fijisProductGrid");
    if (!list.length) {
        grid.innerHTML = `<div style="padding:12px;color:#5A6962;">Tidak ada kotak barang untuk filter ini.</div>`;
        return;
    }

    grid.innerHTML = "";
    list.forEach(it => {
        const isLow = Number(it.systemStock) <= Number(it.minStock);
        const card = document.createElement("div");
        card.className = `Fijis-tile ${isLow ? "low-stock" : ""} ${selectedId === it.id ? "selected" : ""}`;
        card.innerHTML = `
            <div>
                <div class="tile-head">
                    <span class="tile-cat-badge">${esc(it.category)}</span>
                    <span class="tile-status ${isLow ? "st-low" : "st-ok"}">${isLow ? "MENIPIS" : "AMAN"}</span>
                </div>
                <div class="tile-name">${esc(it.name)}</div>
            </div>
            <div class="tile-stock-box">
                <span class="tile-stock-lbl">Stok</span>
                <span class="tile-stock-num">${it.systemStock} ${esc(it.unit)}</span>
            </div>
            <div class="tile-last-note">${esc(it.lastNote || "-")}</div>
            <div class="tile-btns">
                <button type="button" class="tile-action-btn tile-btn-ship" data-ship="${it.id}">Kirim</button>
                <button type="button" class="tile-action-btn tile-btn-in" data-in="${it.id}">+ Masuk</button>
            </div>
        `;

        card.addEventListener("click", (e) => {
            if (e.target.closest("[data-ship]") || e.target.closest("[data-in]")) return;
            selectedId = selectedId === it.id ? null : it.id;
            if (selectedId && !editingId) {
                inpNama.value = it.name;
                inpKategori.value = it.category;
                inpMinStok.value = it.minStock;
            }
            persistAndRender(selectedId ? `Dipilih: ${it.name} (${it.systemStock} ${it.unit}).` : "Pilihan dibersihkan.");
        });

        card.querySelector("[data-ship]").addEventListener("click", (e) => {
            e.stopPropagation();
            selectedId = it.id;
            openShipmentView(it.id);
        });

        card.querySelector("[data-in]").addEventListener("click", (e) => {
            e.stopPropagation();
            selectedId = it.id;
            inpNama.value = it.name;
            inpKategori.value = it.category;
            inpMinStok.value = it.minStock;
            openView("stok-masuk");
            inpQty.focus();
        });

        grid.appendChild(card);
    });
}

function getFilteredInventoryItems() {
    const q = (document.getElementById("globalSearch").value || "").toLowerCase().trim();
    return items.filter(i => {
        const matchCat = selectedCategory === "ALL" || i.category === selectedCategory;
        const matchLow = currentView !== "stok-menipis" || Number(i.systemStock) <= Number(i.minStock);
        const matchQ = !q || i.name.toLowerCase().includes(q) || i.category.toLowerCase().includes(q) || (i.lastNote || "").toLowerCase().includes(q);
        return matchCat && matchLow && matchQ;
    });
}

function renderInventoryTable() {
    const list = getFilteredInventoryItems();
    const tbody = document.getElementById("inventoryTableBody");
    tbody.innerHTML = "";
    list.forEach(it => {
        const diff = calcDiff(it.physicalStock, it.systemStock);
        const isLow = Number(it.systemStock) <= Number(it.minStock);
        const tr = document.createElement("tr");
        if (selectedId === it.id) tr.classList.add("selected");
        const diffColor = diff === 0 ? "#166534" : (diff > 0 ? "#1E40AF" : "#B91C1C");
        tr.innerHTML = `
            <td><strong>${esc(it.name)}</strong></td>
            <td>${esc(it.category)}</td>
            <td><strong>${it.systemStock} ${esc(it.unit)}</strong></td>
            <td>${it.physicalStock} ${esc(it.unit)}</td>
            <td style="font-weight:700;color:${diffColor}">${diff > 0 ? `+${diff}` : diff} ${esc(it.unit)}</td>
            <td style="font-weight:700;color:${isLow ? "#B91C1C" : "#166534"}">${isLow ? "MENIPIS" : "AMAN"}</td>
            <td>${esc(it.lastNote || "-")}</td>
        `;
        tr.addEventListener("click", () => {
            selectedId = selectedId === it.id ? null : it.id;
            if (selectedId && !editingId) {
                inpNama.value = it.name;
                inpKategori.value = it.category;
                inpMinStok.value = it.minStock;
            }
            persistAndRender(selectedId ? `Baris dipilih: ${it.name}` : null);
        });
        tbody.appendChild(tr);
    });
}

function findItemByName(name) {
    return items.find(i => i.name.toLowerCase() === name.toLowerCase());
}

document.getElementById("stockMutationForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = inpNama.value.trim();
    const qty = parseFloat(inpQty.value);
    const minStock = parseFloat(inpMinStok.value);
    const dateStr = inpTanggalMutasi.value || todayISO();
    const category = inpKategori.value;
    const unit = unitFromCategory(category);
    const note = inpCatatan.value.trim();
    const jam = nowShort();

    if (isNaN(qty) || qty < 0) return alert("Masukkan jumlah valid.");

    if (editingId) {
        const idx = items.findIndex(i => i.id === editingId);
        if (idx !== -1) {
            items[idx] = { ...items[idx], name, category, unit, systemStock: qty, physicalStock: qty, minStock, lastNote: `Ubah master (${qty} ${unit}) [${jam}]` };
        }
        editingId = null;
        document.getElementById("btnSubmitIn").textContent = "+ Tambah / Stok Masuk";
        document.getElementById("lblQty").textContent = "Jumlah*";
        document.getElementById("stockMutationForm").reset();
        inpMinStok.value = "5";
        inpTanggalMutasi.value = todayISO();
        persistAndRender(`Master ${name} diperbarui.`);
        return;
    }

    const found = findItemByName(name);
    if (found) {
        if (qty <= 0) return alert("Jumlah stok masuk harus > 0.");
        const oldS = Number(found.systemStock);
        const newS = +(oldS + qty).toFixed(2);
        found.systemStock = newS;
        found.physicalStock = newS;
        found.minStock = minStock;
        found.lastNote = `Masuk +${qty} ${found.unit} (${oldS} → ${newS} ${found.unit})${note ? " · " + note : ""} [${jam}]`;
        recordMovement({ type: "IN", dateStr, item: found, qty, beforeStock: oldS, afterStock: newS, source: "Stok Masuk", note });
        selectedId = found.id;
    } else {
        const created = {
            id: String(Date.now()),
            name,
            category,
            unit,
            systemStock: qty,
            physicalStock: qty,
            minStock,
            lastNote: `Baru +${qty} ${unit}${note ? " · " + note : ""} [${jam}]`
        };
        items.push(created);
        recordMovement({ type: "IN", dateStr, item: created, qty, beforeStock: 0, afterStock: qty, source: "Stok Masuk Baru", note });
        selectedId = created.id;
    }
    inpQty.value = "";
    inpCatatan.value = "";
    persistAndRender(`Stok masuk +${qty} ${unit} dicatat untuk ${name} (${dateStr}).`);
});

document.getElementById("btnSubmitOut").addEventListener("click", () => {
    const name = inpNama.value.trim();
    const qty = parseFloat(inpQty.value);
    const dateStr = inpTanggalMutasi.value || todayISO();
    const note = inpCatatan.value.trim();
    const jam = nowShort();
    const found = findItemByName(name);
    if (!found) return alert("Barang belum terdaftar.");
    if (isNaN(qty) || qty <= 0) return alert("Masukkan jumlah keluar > 0.");
    if (qty > Number(found.systemStock)) return alert(`Stok tidak cukup (tersisa ${found.systemStock} ${found.unit}).`);

    const oldS = Number(found.systemStock);
    const newS = +(oldS - qty).toFixed(2);
    found.systemStock = newS;
    found.physicalStock = newS;
    found.lastNote = `Keluar -${qty} ${found.unit} (${oldS} → ${newS} ${found.unit})${note ? " · " + note : ""} [${jam}]`;
    recordMovement({ type: "OUT", dateStr, item: found, qty, beforeStock: oldS, afterStock: newS, source: "Stok Keluar", note });
    selectedId = found.id;
    inpQty.value = "";
    inpCatatan.value = "";
    persistAndRender(`Stok keluar -${qty} ${found.unit} dicatat pada ${found.name} (${dateStr}).`);
});

document.getElementById("btnEditSelected").addEventListener("click", () => {
    if (!selectedId) return alert("Pilih barang terlebih dahulu.");
    const it = items.find(i => i.id === selectedId);
    if (!it) return;
    editingId = it.id;
    inpNama.value = it.name;
    inpQty.value = it.systemStock;
    inpMinStok.value = it.minStock;
    inpKategori.value = it.category;
    document.getElementById("lblQty").textContent = "Koreksi Stok*";
    document.getElementById("btnSubmitIn").textContent = "Simpan Perubahan";
    openView("stok-masuk");
});

document.getElementById("btnDeleteSelected").addEventListener("click", () => {
    if (!selectedId) return alert("Pilih barang terlebih dahulu.");
    const it = items.find(i => i.id === selectedId);
    if (it && confirm(`Hapus ${it.name}?`)) {
        items = items.filter(i => i.id !== selectedId);
        selectedId = null;
        persistAndRender(`Dihapus: ${it.name}`);
    }
});

document.getElementById("btnShipSelected").addEventListener("click", () => {
    if (!selectedId) return alert("Pilih barang terlebih dahulu.");
    openShipmentView(selectedId);
});

/* STOCK OPNAME */
function renderOpname() {
    const grid = document.getElementById("opnameGrid");
    if (!items.length) {
        grid.innerHTML = `<div style="padding:12px;color:#5A6962;">Belum ada barang untuk opname.</div>`;
        return;
    }
    grid.innerHTML = items.map(it => {
        const sys = Number(it.systemStock || 0);
        const phys = Number(it.physicalStock ?? sys);
        const diff = calcDiff(phys, sys);
        const diffClass = diff === 0 ? "diff-zero" : (diff > 0 ? "diff-plus" : "diff-minus");
        const diffLabel = diff > 0 ? `+${diff} ${esc(it.unit)} (Lebih)` : (diff < 0 ? `${diff} ${esc(it.unit)} (Kurang)` : `0 ${esc(it.unit)} (Pas)`);

        return `
            <div class="opname-card" data-opname-id="${it.id}">
                <strong>${esc(it.name)}</strong>
                <span style="font-size:0.74rem;color:#5A6962;">${esc(it.category)}</span>
                <span>Stok Sistem: <strong>${sys} ${esc(it.unit)}</strong></span>
                <label style="font-size:0.74rem;font-weight:600;">Stok Fisik Aktual:</label>
                <input type="number" step="0.01" min="0" class="opname-val" data-id="${it.id}" data-sys="${sys}" data-unit="${esc(it.unit)}" value="${phys}">
                <div class="opname-diff-line ${diffClass}" id="opnameDiff-${it.id}">Selisih: ${diffLabel}</div>
            </div>
        `;
    }).join("");

    grid.querySelectorAll(".opname-val").forEach(inp => {
        inp.addEventListener("input", () => {
            const id = inp.dataset.id;
            const sys = parseFloat(inp.dataset.sys || "0");
            const unit = inp.dataset.unit || "";
            const val = parseFloat(inp.value);
            const target = document.getElementById(`opnameDiff-${id}`);
            if (!target) return;
            if (isNaN(val)) {
                target.className = "opname-diff-line";
                target.textContent = "Selisih: -";
                return;
            }
            const diff = calcDiff(val, sys);
            target.className = `opname-diff-line ${diff === 0 ? "diff-zero" : (diff > 0 ? "diff-plus" : "diff-minus")}`;
            target.textContent = `Selisih: ${diff > 0 ? `+${diff} ${unit} (Lebih)` : (diff < 0 ? `${diff} ${unit} (Kurang)` : `0 ${unit} (Pas)`)}`;
        });
    });
}

document.getElementById("btnSaveOpname").addEventListener("click", () => {
    const jam = nowShort();
    const syncSystem = document.getElementById("chkSyncOpnameToSystem").checked;
    let diffCount = 0;

    document.querySelectorAll(".opname-val").forEach(inp => {
        const it = items.find(x => x.id === inp.dataset.id);
        const physVal = parseFloat(inp.value);
        if (it && !isNaN(physVal) && physVal >= 0) {
            const sysVal = Number(it.systemStock || 0);
            const diff = calcDiff(physVal, sysVal);
            it.physicalStock = +physVal.toFixed(2);
            if (diff !== 0) diffCount++;

            if (syncSystem && diff !== 0) {
                if (diff > 0) {
                    recordMovement({ type: "IN", dateStr: todayISO(), item: it, qty: diff, beforeStock: sysVal, afterStock: physVal, source: "Opname (+)", note: `Penyesuaian opname fisik (${sysVal} → ${physVal})` });
                } else {
                    recordMovement({ type: "OUT", dateStr: todayISO(), item: it, qty: Math.abs(diff), beforeStock: sysVal, afterStock: physVal, source: "Opname (-)", note: `Penyesuaian opname fisik (${sysVal} → ${physVal})` });
                }
                it.systemStock = +physVal.toFixed(2);
                it.lastNote = `Opname fisik ${physVal} ${it.unit} (selisih ${diff > 0 ? "+" + diff : diff}) [${jam}]`;
            } else if (diff !== 0) {
                it.lastNote = `Opname fisik ${physVal} ${it.unit} vs sistem ${sysVal} (selisih ${diff > 0 ? "+" + diff : diff}) [${jam}]`;
            }
        }
    });

    persistAndRender(`Stock opname disimpan (${diffCount} item berselisih) [${jam}].`);
    alert(`Hasil Stock Opname disimpan. Item dengan selisih: ${diffCount}.`);
});

/* HELPER PDF */
function branchTag() { return session ? session.branch.replace(/\s+/g, "_") : "Cabang"; }
function safeSlug(s) { return String(s || "item").replace(/[^a-zA-Z0-9_-]+/g, "_"); }

function createPdfDoc(title, subtitle, headers, bodyRows, filename) {
    const jspdfLib = window.jspdf && window.jspdf.jsPDF;
    if (!jspdfLib) {
        alert("Library PDF (jsPDF) belum termuat. Pastikan ada koneksi internet untuk memuat CDN jsPDF.");
        return;
    }
    const doc = new jspdfLib({ orientation: "portrait", unit: "mm", format: "a4" });
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text(title, 14, 16);

    doc.setFontSize(9.5);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(90, 105, 98);
    doc.text(subtitle, 14, 22);
    doc.setTextColor(17, 24, 39);

    if (typeof doc.autoTable === "function") {
        doc.autoTable({
            startY: 27,
            head: [headers],
            body: bodyRows,
            styles: { fontSize: 8.5, cellPadding: 2.5 },
            headStyles: { fillColor: [20, 83, 61], textColor: 255 }
        });
    } else {
        let y = 30;
        bodyRows.forEach(r => {
            doc.text(r.join(" | "), 14, y);
            y += 6;
        });
    }

    doc.save(filename);
}

/* 1. LAPORAN PENGIRIMAN: TABEL ATAS INFO PENGIRIMAN + TABEL BAWAH RINCIAN BARANG HIJAU TERPISAH */
function downloadShipmentRowReport(s) {
    const jspdfLib = window.jspdf && window.jspdf.jsPDF;
    if (!jspdfLib) {
        alert("Library PDF (jsPDF) belum termuat. Pastikan ada koneksi internet untuk memuat CDN jsPDF.");
        return;
    }

    const branchName = session ? session.branch : "-";
    const officerName = session ? session.user : "-";
    const doc = new jspdfLib({ orientation: "portrait", unit: "mm", format: "a4" });

    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text(`Laporan Pengiriman Barang - Cabang ${branchName}`, 14, 16);

    doc.setFontSize(9.5);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(90, 105, 98);
    doc.text(`No. Surat Jalan: ${s.noSurat} · Tanggal Cetak: ${todayISO()} · Petugas: ${officerName}`, 14, 22);
    doc.setTextColor(17, 24, 39);

    const infoRows = [
        ["Cabang", branchName],
        ["No. Surat Jalan", s.noSurat],
        ["Tanggal Kirim", s.date],
        ["Tujuan", s.destination],
        ["Kurir", s.courier || "-"],
        ["Status", s.status],
        ["Catatan", s.note || "-"]
    ];

    const detailRows = (s.items && s.items.length ? s.items : []).map((x, idx) => [
        String(idx + 1),
        x.name || "-",
        String(x.qty ?? "-"),
        x.unit || "-",
        s.note || "-"
    ]);
    if (!detailRows.length) {
        detailRows.push(["1", "-", "-", "-", "-"]);
    }

    if (typeof doc.autoTable === "function") {
        doc.autoTable({
            startY: 27,
            head: [["Informasi Pengiriman", "Keterangan"]],
            body: infoRows,
            theme: "grid",
            styles: { fontSize: 8.5, cellPadding: 2.5, lineColor: [180, 200, 190], lineWidth: 0.2 },
            headStyles: { fillColor: [20, 83, 61], textColor: [255, 255, 255], fontStyle: "bold" }
        });

        const nextY = (doc.lastAutoTable && doc.lastAutoTable.finalY ? doc.lastAutoTable.finalY : 75) + 10;

        doc.setFontSize(10.5);
        doc.setFont("helvetica", "bold");
        doc.text("Rincian Barang Dikirim", 14, nextY - 3);

        doc.autoTable({
            startY: nextY,
            head: [["No.", "Nama Barang", "Jumlah", "Satuan", "Keterangan"]],
            body: detailRows,
            theme: "grid",
            styles: {
                fontSize: 8.5,
                cellPadding: 2.5,
                textColor: [17, 24, 39],
                lineColor: [130, 175, 152],
                lineWidth: 0.25
            },
            headStyles: {
                fillColor: [167, 227, 196],
                textColor: [17, 24, 39],
                fontStyle: "bold",
                halign: "center"
            },
            columnStyles: {
                0: { halign: "center", cellWidth: 14 },
                1: { halign: "left" },
                2: { halign: "center", cellWidth: 24 },
                3: { halign: "center", cellWidth: 24 },
                4: { halign: "center", cellWidth: 42 }
            }
        });
    } else {
        let y = 30;
        infoRows.forEach(r => {
            doc.text(`${r[0]}: ${r[1]}`, 14, y);
            y += 6;
        });
        y += 6;
        doc.text("Rincian Barang Dikirim:", 14, y);
        y += 6;
        detailRows.forEach(r => {
            doc.text(`${r[0]}. ${r[1]} | Jumlah: ${r[2]} ${r[3]} | Ket: ${r[4]}`, 14, y);
            y += 6;
        });
    }

    doc.save(`Fijis_${branchTag()}_Pengiriman_${safeSlug(s.noSurat)}_${s.date}.pdf`);
    document.getElementById("statusLogText").textContent = `Laporan PDF pengiriman ${s.noSurat} diunduh.`;
}

/* 2. LAPORAN STOK MASUK & KELUAR BULANAN: DOWNLOAD PDF GABUNGAN SEMUA BARANG */
function getFilteredMovements(type) {
    const q = (document.getElementById("globalSearch").value || "").toLowerCase().trim();
    const monthVal = type === "IN" ? filterMonthIn.value : filterMonthOut.value;
    return movements.filter(m => {
        if (m.type !== type) return false;
        if (monthVal && m.month !== monthVal) return false;
        if (!q) return true;
        const hay = `${m.date} ${m.month} ${m.itemName} ${m.category} ${m.source} ${m.note}`.toLowerCase();
        return hay.includes(q);
    });
}

function downloadCombinedMovementsPdf(type) {
    const isIn = type === "IN";
    const list = getFilteredMovements(type);
    if (!list.length) return alert(`Tidak ada data ${isIn ? "stok masuk" : "stok keluar"} untuk diunduh.`);

    const branchName = session ? session.branch : "-";
    const officerName = session ? session.user : "-";
    const ym = (isIn ? filterMonthIn.value : filterMonthOut.value) || "Semua_Bulan";

    if (isIn) {
        createPdfDoc(
            `Laporan Gabungan Stok Masuk - Cabang ${branchName}`,
            `Periode: ${ym} · Total Item: ${list.length} · Tanggal Cetak: ${todayISO()} · Petugas: ${officerName}`,
            ["Tanggal", "Nama Barang", "Kategori", "Qty Masuk", "Stok Sebelum", "Stok Sesudah", "Catatan"],
            list.map(m => [
                m.date,
                m.itemName,
                m.category,
                `+${m.qty} ${m.unit}`,
                `${m.beforeStock} ${m.unit}`,
                `${m.afterStock} ${m.unit}`,
                m.note || "-"
            ]),
            `Fijis_${branchTag()}_Gabungan_Stok_Masuk_${ym}.pdf`
        );
        document.getElementById("statusLogText").textContent = `Laporan PDF gabungan Stok Masuk (${ym}) diunduh.`;
    } else {
        createPdfDoc(
            `Laporan Gabungan Stok Keluar - Cabang ${branchName}`,
            `Periode: ${ym} · Total Item: ${list.length} · Tanggal Cetak: ${todayISO()} · Petugas: ${officerName}`,
            ["Tanggal", "Nama Barang", "Kategori", "Sumber", "Qty Keluar", "Stok Sebelum", "Stok Sesudah", "Catatan"],
            list.map(m => [
                m.date,
                m.itemName,
                m.category,
                m.source,
                `-${m.qty} ${m.unit}`,
                `${m.beforeStock} ${m.unit}`,
                `${m.afterStock} ${m.unit}`,
                m.note || "-"
            ]),
            `Fijis_${branchTag()}_Gabungan_Stok_Keluar_${ym}.pdf`
        );
        document.getElementById("statusLogText").textContent = `Laporan PDF gabungan Stok Keluar (${ym}) diunduh.`;
    }
}

document.getElementById("btnDownloadCombinedStockInPdf").addEventListener("click", () => downloadCombinedMovementsPdf("IN"));
document.getElementById("btnDownloadCombinedStockOutPdf").addEventListener("click", () => downloadCombinedMovementsPdf("OUT"));

/* 3. LAPORAN STOK & MUTASI / STOK MENIPIS: DOWNLOAD PDF GABUNGAN SEMUA BARANG */
document.getElementById("btnDownloadCombinedInventoryPdf").addEventListener("click", () => {
    const list = getFilteredInventoryItems();
    if (!list.length) return alert("Tidak ada data stok barang untuk diunduh.");

    const branchName = session ? session.branch : "-";
    const officerName = session ? session.user : "-";
    const isLowView = currentView === "stok-menipis";
    const title = isLowView
        ? `Laporan Gabungan Stok Menipis - Cabang ${branchName}`
        : `Laporan Gabungan Stok & Mutasi - Cabang ${branchName}`;
    const filePrefix = isLowView ? "Gabungan_Stok_Menipis" : "Gabungan_Stok_Mutasi";

    createPdfDoc(
        title,
        `Total Item: ${list.length} · Tanggal Cetak: ${todayISO()} · Petugas: ${officerName}`,
        ["Nama Barang", "Kategori", "Stok Sistem", "Stok Fisik", "Selisih", "Status", "Mutasi Terakhir"],
        list.map(it => {
            const diff = calcDiff(it.physicalStock, it.systemStock);
            const isLow = Number(it.systemStock) <= Number(it.minStock);
            return [
                it.name,
                it.category,
                `${it.systemStock} ${it.unit}`,
                `${it.physicalStock} ${it.unit}`,
                `${diff > 0 ? "+" + diff : diff} ${it.unit}`,
                isLow ? "MENIPIS" : "AMAN",
                it.lastNote || "-"
            ];
        }),
        `Fijis_${branchTag()}_${filePrefix}_${todayISO()}.pdf`
    );
    document.getElementById("statusLogText").textContent = `Laporan PDF gabungan stok (${list.length} barang) diunduh.`;
});

function renderStockInReport() {
    const body = document.getElementById("stockInReportBody");
    const list = getFilteredMovements("IN");
    if (!list.length) {
        body.innerHTML = `<tr><td colspan="8" style="text-align:center;color:#5A6962;">Tidak ada data stok masuk untuk bulan/filter ini.</td></tr>`;
        return;
    }
    body.innerHTML = "";
    list.forEach(m => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${esc(m.date)}</td>
            <td><strong>${esc(m.month)}</strong></td>
            <td><strong>${esc(m.itemName)}</strong></td>
            <td>${esc(m.category)}</td>
            <td style="font-weight:700;color:#166534;">+${m.qty} ${esc(m.unit)}</td>
            <td>${m.beforeStock} ${esc(m.unit)}</td>
            <td><strong>${m.afterStock} ${esc(m.unit)}</strong></td>
            <td>${esc(m.note || "-")}</td>
        `;
        body.appendChild(tr);
    });
}

function renderStockOutReport() {
    const body = document.getElementById("stockOutReportBody");
    const list = getFilteredMovements("OUT");
    if (!list.length) {
        body.innerHTML = `<tr><td colspan="9" style="text-align:center;color:#5A6962;">Tidak ada data stok keluar untuk bulan/filter ini.</td></tr>`;
        return;
    }
    body.innerHTML = "";
    list.forEach(m => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${esc(m.date)}</td>
            <td><strong>${esc(m.month)}</strong></td>
            <td><strong>${esc(m.itemName)}</strong></td>
            <td>${esc(m.category)}</td>
            <td>${esc(m.source)}</td>
            <td style="font-weight:700;color:#B91C1C;">-${m.qty} ${esc(m.unit)}</td>
            <td>${m.beforeStock} ${esc(m.unit)}</td>
            <td><strong>${m.afterStock} ${esc(m.unit)}</strong></td>
            <td>${esc(m.note || "-")}</td>
        `;
        body.appendChild(tr);
    });
}

filterMonthIn.addEventListener("change", renderStockInReport);
filterMonthOut.addEventListener("change", renderStockOutReport);

/* PENGIRIMAN */
function refreshShipSelect(prefId) {
    shipItemSelect.innerHTML = items.map(i => `<option value="${i.id}">${esc(i.name)} (Stok: ${i.systemStock} ${esc(i.unit)})</option>`).join("");
    if (prefId && items.some(i => i.id === prefId)) shipItemSelect.value = prefId;
    updateShipPreview();
}

function updateShipPreview() {
    const it = items.find(i => i.id === shipItemSelect.value);
    if (!it) return shipStockPreview.textContent = "-";
    const inDraft = draftLines.filter(l => l.itemId === it.id).reduce((a, b) => a + Number(b.qty), 0);
    shipStockPreview.textContent = `${+(Number(it.systemStock) - inDraft).toFixed(2)} ${it.unit}`;
}

shipItemSelect.addEventListener("change", updateShipPreview);

function openShipmentView(prefId) {
    openView("pengiriman-barang");
    if (!shipTanggal.value) shipTanggal.value = todayISO();
    refreshShipSelect(prefId);
    if (prefId) shipItemQty.value = "1";
}

document.getElementById("btnAddShipItem").addEventListener("click", () => {
    const it = items.find(i => i.id === shipItemSelect.value);
    const qty = parseFloat(shipItemQty.value);
    if (!it) return alert("Pilih barang.");
    if (isNaN(qty) || qty <= 0) return alert("Masukkan qty > 0.");
    const inDraft = draftLines.filter(l => l.itemId === it.id).reduce((a, b) => a + Number(b.qty), 0);
    if (inDraft + qty > Number(it.systemStock)) return alert(`Stok ${it.name} tidak cukup.`);

    const ex = draftLines.find(l => l.itemId === it.id);
    if (ex) ex.qty = +(Number(ex.qty) + qty).toFixed(2);
    else draftLines.push({ itemId: it.id, name: it.name, unit: it.unit, qty: +qty.toFixed(2) });

    shipItemQty.value = "";
    renderDraftLines();
    updateShipPreview();
});

function renderDraftLines() {
    if (!draftLines.length) {
        shipDraftBody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:#5A6962;">Belum ada item di daftar pengiriman.</td></tr>`;
        return;
    }
    shipDraftBody.innerHTML = "";
    draftLines.forEach((l, idx) => {
        const master = items.find(i => i.id === l.itemId);
        const cur = master ? Number(master.systemStock) : 0;
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${esc(l.name)}</td>
            <td>${cur} ${esc(l.unit)}</td>
            <td><strong>${l.qty} ${esc(l.unit)}</strong></td>
            <td>${+(cur - Number(l.qty)).toFixed(2)} ${esc(l.unit)}</td>
            <td><button type="button" class="bo-btn-danger" data-del="${idx}">Hapus</button></td>
        `;
        tr.querySelector("[data-del]").addEventListener("click", () => {
            draftLines.splice(idx, 1);
            renderDraftLines();
            updateShipPreview();
        });
        shipDraftBody.appendChild(tr);
    });
}

document.getElementById("shipmentForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!draftLines.length) return alert("Tambahkan minimal 1 barang.");
    const noSurat = shipNoSurat.value.trim();
    const destination = shipTujuan.value.trim();
    const date = shipTanggal.value || todayISO();
    const courier = shipKurir.value.trim() || "Kurir Internal";
    const note = shipCatatan.value.trim() || "-";
    const jam = nowShort();

    for (const l of draftLines) {
        const m = items.find(i => i.id === l.itemId);
        if (!m || Number(l.qty) > Number(m.systemStock)) return alert(`Stok ${l.name} tidak mencukupi.`);
    }

    const snap = [];
    draftLines.forEach(l => {
        const m = items.find(i => i.id === l.itemId);
        const oldS = Number(m.systemStock);
        const newS = +(oldS - Number(l.qty)).toFixed(2);
        m.systemStock = newS;
        m.physicalStock = newS;
        m.lastNote = `Kirim -${l.qty} ${m.unit} → ${destination} (${oldS} → ${newS} ${m.unit}) [${jam}]`;
        recordMovement({ type: "OUT", dateStr: date, item: m, qty: l.qty, beforeStock: oldS, afterStock: newS, source: "Pengiriman", note: `${noSurat} → ${destination}` });
        snap.push({ ...l });
    });

    shipments.unshift({ id: "SHP-" + Date.now(), noSurat, date, destination, courier, note, status: "TERKIRIM", items: snap });
    draftLines = [];
    shipNoSurat.value = "";
    shipTujuan.value = "";
    shipKurir.value = "";
    shipCatatan.value = "";
    persistAndRender(`Pengiriman ${noSurat} diproses [${jam}].`);
    alert(`Pengiriman ${noSurat} berhasil! Stok barang berkurang.`);
    openView("dashboard");
});

function getFilteredShipments() {
    const q = (document.getElementById("globalSearch").value || "").toLowerCase().trim();
    const st = document.getElementById("filterShipStatus").value;
    const dt = document.getElementById("filterShipDate").value;
    return shipments.filter(s => {
        const okSt = st === "ALL" || s.status === st;
        const okDt = !dt || s.date === dt;
        const txt = `${s.noSurat} ${s.destination} ${s.courier} ${s.note} ${(s.items || []).map(x => x.name).join(" ")}`.toLowerCase();
        return okSt && okDt && (!q || txt.includes(q));
    });
}

function renderShipmentReport() {
    const body = document.getElementById("shipmentReportBody");
    const list = getFilteredShipments();
    if (!list.length) {
        body.innerHTML = `<tr><td colspan="9" style="text-align:center;color:#5A6962;">Tidak ada data pengiriman.</td></tr>`;
        return;
    }
    body.innerHTML = "";
    list.forEach(s => {
        const itemsText = (s.items || []).map(x => `${x.name} (${x.qty} ${x.unit})`).join(", ") || "-";
        const qtyText = (s.items || []).map(x => `${x.qty} ${x.unit}`).join(", ") || "-";
        const isVoid = s.status === "DIBATALKAN";
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td><strong>${esc(s.noSurat)}</strong></td>
            <td>${esc(s.date)}</td>
            <td>${esc(s.destination)}</td>
            <td>${esc(s.courier || "-")}</td>
            <td>${esc(itemsText)}</td>
            <td><strong>${esc(qtyText)}</strong></td>
            <td style="font-weight:700;color:${isVoid ? "#B91C1C" : "#166534"}">${esc(s.status)}</td>
            <td>${esc(s.note || "-")}</td>
            <td>
                <div class="row-action-group">
                    ${isVoid ? "-" : `<button type="button" class="bo-btn-danger" data-void="${s.id}">Batalkan</button>`}
                    <button type="button" class="bo-btn-download-row" data-dl-shp="${s.id}">Download Laporan</button>
                </div>
            </td>
        `;
        const b = tr.querySelector("[data-void]");
        if (b) {
            b.addEventListener("click", () => {
                if (!confirm(`Batalkan pengiriman ${s.noSurat}? Stok akan dikembalikan.`)) return;
                const jam = nowShort();
                (s.items || []).forEach(l => {
                    const m = items.find(i => i.id === l.itemId || i.name.toLowerCase() === String(l.name || "").toLowerCase());
                    if (m) {
                        const oldS = Number(m.systemStock);
                        const newS = +(oldS + Number(l.qty)).toFixed(2);
                        m.systemStock = newS;
                        m.physicalStock = newS;
                        m.lastNote = `Batal ${s.noSurat} +${l.qty} ${m.unit} (${oldS} → ${newS} ${m.unit}) [${jam}]`;
                        recordMovement({ type: "IN", dateStr: todayISO(), item: m, qty: l.qty, beforeStock: oldS, afterStock: newS, source: "Batal Kirim", note: `Batal ${s.noSurat}` });
                    }
                });
                s.status = "DIBATALKAN";
                persistAndRender(`Pengiriman ${s.noSurat} dibatalkan & stok dikembalikan [${jam}].`);
            });
        }
        tr.querySelector("[data-dl-shp]").addEventListener("click", (e) => {
            e.stopPropagation();
            downloadShipmentRowReport(s);
        });
        body.appendChild(tr);
    });
}

document.getElementById("filterShipDate").addEventListener("change", renderShipmentReport);
document.getElementById("filterShipStatus").addEventListener("change", renderShipmentReport);

const viewTitles = {
    "dashboard": "Dashboard",
    "produk-stok": "Daftar Produk & Kotak",
    "stok-masuk": "Stok Masuk (+)",
    "stok-keluar": "Stok Keluar (-)",
    "stock-opname": "Stock Opname",
    "pengiriman-barang": "Buat Pengiriman",
    "laporan-pengiriman": "Laporan Pengiriman",
    "laporan-stok-masuk": "Laporan Stok Masuk Bulanan",
    "laporan-stok-keluar": "Laporan Stok Keluar Bulanan",
    "laporan-stok": "Laporan Stok & Mutasi",
    "stok-menipis": "Stok Menipis"
};

function openView(view) {
    currentView = view;
    document.querySelectorAll(".bo-nav-btn[data-view]").forEach(b => b.classList.toggle("active", b.dataset.view === view));
    document.getElementById("pageTitle").textContent = viewTitles[view] || "Fijis Backoffice";
    document.getElementById("pageBreadcrumb").textContent = `Cabang ${session ? session.branch : "-"} · ${viewTitles[view] || view}`;

    document.getElementById("viewDashboard").classList.toggle("hidden", !["dashboard", "produk-stok", "stok-menipis"].includes(view));
    document.getElementById("viewStockForm").classList.toggle("hidden", !["stok-masuk", "stok-keluar"].includes(view));
    document.getElementById("viewOpname").classList.toggle("hidden", view !== "stock-opname");
    document.getElementById("viewStockInReport").classList.toggle("hidden", view !== "laporan-stok-masuk");
    document.getElementById("viewStockOutReport").classList.toggle("hidden", view !== "laporan-stok-keluar");
    document.getElementById("viewShipment").classList.toggle("hidden", view !== "pengiriman-barang");
    document.getElementById("viewShipmentReport").classList.toggle("hidden", view !== "laporan-pengiriman");
    document.getElementById("viewInventoryTableSection").classList.toggle("hidden", ["pengiriman-barang", "laporan-pengiriman", "laporan-stok-masuk", "laporan-stok-keluar", "stock-opname"].includes(view));

    renderTiles();
    renderInventoryTable();
    renderStockInReport();
    renderStockOutReport();
    renderShipmentReport();
}

document.querySelectorAll(".bo-nav-btn[data-view]").forEach(btn => {
    btn.addEventListener("click", () => openView(btn.dataset.view));
});
document.getElementById("btnTopNewShipment").addEventListener("click", () => openShipmentView(selectedId));
document.getElementById("btnToggleSidebar").addEventListener("click", () => {
    document.getElementById("boSidebar").classList.toggle("collapsed");
});
document.getElementById("globalSearch").addEventListener("input", () => {
    renderTiles();
    renderInventoryTable();
    renderStockInReport();
    renderStockOutReport();
    renderShipmentReport();
});

document.getElementById("btnSideReset").addEventListener("click", () => {
    if (!session) return;
    if (confirm(`Reset data cabang ${session.branch} ke contoh awal?`)) {
        items = makeDefaultItems(session.branch);
        shipments = makeDefaultShipments(session.branch);
        movements = makeDefaultMovements(session.branch);
        draftLines = [];
        selectedId = null;
        editingId = null;
        persistAndRender(`Data cabang ${session.branch} direset.`);
    }
});

if (session && BRANCHES.includes(session.branch)) {
    enterApp();
} else {
    showLogin("Jakarta");
}


/* ICON GAMBAR LOGIN & DASHBOARD FIJIS */
const KEY_FIJIS_LOGO_CUSTOM = "fijis_custom_logo_icon_v12";
const DEFAULT_FIJIS_LOGO_SRC = "fijis-logo.png";

function getFijisLogoSrc() {
    try {
        return localStorage.getItem(KEY_FIJIS_LOGO_CUSTOM) || DEFAULT_FIJIS_LOGO_SRC;
    } catch (_) {
        return DEFAULT_FIJIS_LOGO_SRC;
    }
}

function applyFijisLogoIcons() {
    const src = getFijisLogoSrc();
    const pairs = [
        ["loginLogoImg", "loginLogoFallback"],
        ["sidebarLogoImg", "sidebarLogoFallback"],
        ["dashLogoImg", "dashLogoFallback"]
    ];
    pairs.forEach(([imgId, fbId]) => {
        const imgEl = document.getElementById(imgId);
        const fbEl = document.getElementById(fbId);
        if (!imgEl) return;
        if (fbEl) fbEl.classList.add("hidden");
        imgEl.classList.remove("hidden");
        imgEl.src = src;
        imgEl.onerror = () => {
            imgEl.classList.add("hidden");
            if (fbEl) fbEl.classList.remove("hidden");
        };
        if (!imgEl.complete || imgEl.naturalWidth === 0) {
            imgEl.classList.add("hidden");
            if (fbEl) fbEl.classList.remove("hidden");
        }
    });
}

function bindLogoUploader(inputId) {
    const inp = document.getElementById(inputId);
    if (!inp) return;
    inp.addEventListener("change", (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            try {
                localStorage.setItem(KEY_FIJIS_LOGO_CUSTOM, reader.result);
            } catch (_) {}
            applyFijisLogoIcons();
            const logEl = document.getElementById("statusLogText");
            if (logEl) logEl.textContent = "Icon gambar Fijis diperbarui.";
        };
        reader.readAsDataURL(file);
    });
}

bindLogoUploader("loginLogoFile");
bindLogoUploader("dashboardLogoFile");
applyFijisLogoIcons();

/* DATABASE NAMA KOTA & PASSWORD LOGIN */
const KEY_CITY_DB_FIJIS = "fijis_city_login_database_v12";
const DEFAULT_CITY_DATABASE = [
    { city: "Jakarta", code: "JKT", defaultUser: "admin.jakarta", password: "1234", updatedAt: todayISO() },
    { city: "Cikampek", code: "CKP", defaultUser: "admin.cikampek", password: "1234", updatedAt: todayISO() },
    { city: "Karawang", code: "KRW", defaultUser: "admin.karawang", password: "1234", updatedAt: todayISO() },
    { city: "Sipresso", code: "SPR", defaultUser: "admin.sipresso", password: "1234", updatedAt: todayISO() },
    { city: "Bogor", code: "BGR", defaultUser: "admin.bogor", password: "1234", updatedAt: todayISO() }
];

function loadCityDatabase() {
    try {
        const raw = localStorage.getItem(KEY_CITY_DB_FIJIS);
        if (!raw) {
            localStorage.setItem(KEY_CITY_DB_FIJIS, JSON.stringify(DEFAULT_CITY_DATABASE));
            return JSON.parse(JSON.stringify(DEFAULT_CITY_DATABASE));
        }
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) && parsed.length ? parsed : JSON.parse(JSON.stringify(DEFAULT_CITY_DATABASE));
    } catch (_) {
        return JSON.parse(JSON.stringify(DEFAULT_CITY_DATABASE));
    }
}

let cityDatabase = loadCityDatabase();

function saveCityDatabase() {
    try {
        localStorage.setItem(KEY_CITY_DB_FIJIS, JSON.stringify(cityDatabase));
    } catch (_) {}
}

function getCityRecord(cityName) {
    return cityDatabase.find(r => r.city.toLowerCase() === String(cityName || "").toLowerCase()) || null;
}

function syncCitySelectorsAndChips() {
    const selLogin = document.getElementById("loginCabang");
    const selOutlet = document.getElementById("outletSelector");
    const chipsBox = document.getElementById("quickBranchChips");

    const prevLogin = selLogin ? selLogin.value : "Jakarta";
    const prevOutlet = selOutlet ? selOutlet.value : (session ? session.branch : "Jakarta");

    if (selLogin) {
        selLogin.innerHTML = cityDatabase.map(r => `<option value="${esc(r.city)}">${esc(r.city)} (${esc(r.code)})</option>`).join("");
        if (cityDatabase.some(r => r.city === prevLogin)) selLogin.value = prevLogin;
    }

    if (selOutlet) {
        selOutlet.innerHTML = cityDatabase.map(r => `<option value="${esc(r.city)}">${esc(r.city)} (${esc(r.code)})</option>`).join("");
        if (cityDatabase.some(r => r.city === prevOutlet)) selOutlet.value = prevOutlet;
    }

    if (chipsBox) {
        chipsBox.innerHTML = cityDatabase.map(r =>
            `<button type="button" class="quick-branch-btn" data-branch="${esc(r.city)}">${esc(r.city)}</button>`
        ).join("");
        chipsBox.querySelectorAll(".quick-branch-btn").forEach(btn => {
            btn.addEventListener("click", () => {
                const b = btn.dataset.branch;
                const rec = getCityRecord(b);
                if (selLogin) selLogin.value = b;
                if (loginUser) loginUser.value = rec ? rec.defaultUser : `admin.${b.toLowerCase()}`;
                if (loginPass) loginPass.value = rec ? rec.password : "1234";
            });
        });
    }
}

function renderCityDatabaseTable() {
    const tbody = document.getElementById("cityDatabaseTableBody");
    if (!tbody) return;
    const q = (document.getElementById("globalSearch")?.value || "").toLowerCase().trim();
    const list = cityDatabase.filter(r =>
        !q || `${r.city} ${r.code} ${r.defaultUser} ${r.password}`.toLowerCase().includes(q)
    );

    if (!list.length) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:#5A6962;">Belum ada data kota di database.</td></tr>`;
        return;
    }

    tbody.innerHTML = "";
    list.forEach(rec => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td><strong>${esc(rec.code)}</strong></td>
            <td><strong>${esc(rec.city)}</strong></td>
            <td>${esc(rec.defaultUser)}</td>
            <td><code>${esc(rec.password)}</code></td>
            <td>${esc(rec.updatedAt || todayISO())}</td>
            <td>
                <div class="row-action-group">
                    <button type="button" class="bo-sec-btn" data-edit-city="${esc(rec.city)}">Edit</button>
                    <button type="button" class="bo-btn-danger" data-del-city="${esc(rec.city)}">Hapus</button>
                </div>
            </td>
        `;
        tr.querySelector("[data-edit-city]").addEventListener("click", () => {
            document.getElementById("cityDbName").value = rec.city;
            document.getElementById("cityDbCode").value = rec.code;
            document.getElementById("cityDbDefaultUser").value = rec.defaultUser;
            document.getElementById("cityDbPassword").value = rec.password;
            document.getElementById("cityDbName").focus();
        });
        tr.querySelector("[data-del-city]").addEventListener("click", () => {
            if (cityDatabase.length <= 1) return alert("Minimal harus ada 1 kota di database.");
            if (!confirm(`Hapus kota ${rec.city} dari database login?`)) return;
            cityDatabase = cityDatabase.filter(x => x.city !== rec.city);
            saveCityDatabase();
            syncCitySelectorsAndChips();
            renderCityDatabaseTable();
            document.getElementById("statusLogText").textContent = `Kota ${rec.city} dihapus dari database login.`;
        });
        tbody.appendChild(tr);
    });
}

const loginFormEl = document.getElementById("branchLoginForm");
if (loginFormEl) {
    loginFormEl.addEventListener("submit", (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();
        const branch = loginCabang.value;
        const rec = getCityRecord(branch);
        const user = (loginUser && loginUser.value.trim()) || (rec ? rec.defaultUser : `admin.${branch.toLowerCase()}`);
        const pass = loginPass.value.trim();
        const expected = rec ? String(rec.password) : (BRANCH_PASSWORDS[branch] || "1234");
        if (pass !== expected) return alert(`Password login salah untuk kota ${branch}. Password database: ${expected}`);

        session = { branch, user, loginAt: new Date().toISOString() };
        localStorage.setItem(KEY_SESSION, JSON.stringify(session));
        loginPass.value = "";
        enterApp();
    }, true);
}

const cityDbFormEl = document.getElementById("cityDbForm");
if (cityDbFormEl) {
    cityDbFormEl.addEventListener("submit", (e) => {
        e.preventDefault();
        const city = document.getElementById("cityDbName").value.trim();
        const code = document.getElementById("cityDbCode").value.trim().toUpperCase();
        const defaultUser = document.getElementById("cityDbDefaultUser").value.trim();
        const password = document.getElementById("cityDbPassword").value.trim();
        if (!city || !code || !defaultUser || !password) return alert("Lengkapi semua field kota dan password.");

        const idx = cityDatabase.findIndex(r => r.city.toLowerCase() === city.toLowerCase());
        const entry = { city, code, defaultUser, password, updatedAt: todayISO() };
        if (idx !== -1) {
            cityDatabase[idx] = entry;
        } else {
            cityDatabase.push(entry);
        }
        saveCityDatabase();
        syncCitySelectorsAndChips();
        renderCityDatabaseTable();
        cityDbFormEl.reset();
        document.getElementById("statusLogText").textContent = `Database kota ${city} & password disimpan.`;
    });
}

document.getElementById("btnClearCityDbForm")?.addEventListener("click", () => cityDbFormEl?.reset());

document.getElementById("btnExportCityDbJson")?.addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(cityDatabase, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `fijis_database_kota_password_${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
});

document.getElementById("importCityDbFile")?.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
        try {
            const imported = JSON.parse(reader.result);
            if (!Array.isArray(imported) || !imported.length) return alert("Format JSON tidak valid.");
            cityDatabase = imported.map(x => ({
                city: String(x.city || "").trim(),
                code: String(x.code || "KOT").trim().toUpperCase(),
                defaultUser: String(x.defaultUser || "admin").trim(),
                password: String(x.password || "1234").trim(),
                updatedAt: x.updatedAt || todayISO()
            })).filter(x => x.city);
            saveCityDatabase();
            syncCitySelectorsAndChips();
            renderCityDatabaseTable();
            document.getElementById("statusLogText").textContent = "Database kota & password berhasil di-import.";
        } catch (_) {
            alert("Gagal membaca file JSON.");
        }
    };
    reader.readAsText(file);
});

const origOpenView = typeof openView === "function" ? openView : null;
if (origOpenView) {
    openView = function(view) {
        const citySec = document.getElementById("viewCityDatabase");
        if (citySec) citySec.classList.toggle("hidden", view !== "database-kota");
        origOpenView(view);
        if (view === "database-kota") {
            document.getElementById("pageTitle").textContent = "Database Kota & Password";
            document.getElementById("pageBreadcrumb").textContent = `Kota ${session ? session.branch : "-"} · Database Kota & Password Login`;
            document.getElementById("viewInventoryTableSection")?.classList.add("hidden");
            renderCityDatabaseTable();
        }
    };
    document.querySelectorAll('.bo-nav-btn[data-view="database-kota"]').forEach(btn => {
        btn.addEventListener("click", () => openView("database-kota"));
    });
}

syncCitySelectorsAndChips();
renderCityDatabaseTable();


/* MULTI-PAGE NAVIGATION FOR SEPARATE HTML / PHP FILES */
(function() {
    const PAGE_ROUTES = {
        "dashboard": "index.html",
        "produk-stok": "index.html",
        "stok-masuk": "stock masuk.html",
        "stok-keluar": "stock keluar.html",
        "stock-opname": "stock opname.html",
        "pengiriman-barang": "pengiriman barang.html",
        "laporan-pengiriman": "laporan pengiriman.html",
        "laporan-stok-masuk": "laporan stok masuk.html",
        "laporan-stok-keluar": "laporan stok keluar.html",
        "laporan-stok": "laporan stok.html",
        "stok-menipis": "stok menipis.html",
        "database-kota": "database kota.html"
    };

    document.querySelectorAll(".bo-nav-btn[data-view]").forEach(btn => {
        btn.addEventListener("click", function(e) {
            const v = btn.dataset.view;
            const targetFile = PAGE_ROUTES[v];
            if (!targetFile) return;
            const curPath = decodeURIComponent(window.location.pathname.split("/").pop() || "index.html");
            if (curPath !== targetFile) {
                e.preventDefault();
                e.stopImmediatePropagation();
                window.location.href = targetFile;
            }
        }, true);
    });

    const btnTopShip = document.getElementById("btnTopNewShipment");
    if (btnTopShip) {
        btnTopShip.addEventListener("click", function(e) {
            const curPath = decodeURIComponent(window.location.pathname.split("/").pop() || "index.html");
            if (curPath !== "pengiriman barang.html") {
                e.preventDefault();
                e.stopImmediatePropagation();
                window.location.href = "pengiriman barang.html";
            }
        }, true);
    }

    const btnLogoutEl = document.getElementById("btnLogout");
    if (btnLogoutEl) {
        btnLogoutEl.addEventListener("click", function(e) {
            e.preventDefault();
            e.stopImmediatePropagation();
            localStorage.removeItem(KEY_SESSION);
            window.location.href = "login.php";
        }, true);
    }
})();
