<?php
// login.php - Gerbang Login Nama Kota & Password dengan Icon Gambar Fijis
header("Content-Type: text/html; charset=UTF-8");
?>
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="theme-color" content="#14362B">
    <title> Fijis </title>
    <link rel="manifest" href="manifest.json">
    <link rel="apple-touch-icon" href="icon-192.jpg">
    <link rel="stylesheet" href="style.css">
</head>
<body class="login-page-only">
    <!-- LAYAR LOGIN KOTA & PASSWORD DENGAN ICON GAMBAR -->
    <div id="loginScreen" class="login-screen">
        <div class="login-card">
            <div class="login-brand">
                <div class="fijis-logo-box login-logo-box" title="Icon Gambar Login Fijis">
                    <img id="loginLogoImg" src="fijis-logo.jpg" alt="Icon Gambar Login Fijis" class="fijis-logo-img">
                    <span id="loginLogoFallback" class="fijis-logo-fallback hidden">FJ</span>
                    <label for="loginLogoFile" class="logo-edit-btn" title="Ganti Icon Gambar Login">✎</label>
                    <input type="file" id="loginLogoFile" accept="image/*" class="hidden">
                </div>
                <div>
                    <div class="login-title">Fijis Inventory</div>
                    <div class="login-sub">Login Nama Kota & Password</div>
                </div>
            </div>

            <form id="branchLoginForm" class="login-form">
                <div class="bo-field">
                    <label for="loginCabang">Nama Kota*</label>
                    <select id="loginCabang" required>
                        <option value="Jakarta">Jakarta</option>
                       
                    </select>
                </div>

                <input type="hidden" id="loginUser" value="admin.kota">

                <div class="bo-field">
                    <label for="loginPass">Password*</label>
                    <input type="password" id="loginPass" required placeholder="Masukkan Password Kota">
                </div>

                <div class="login-hint">
                    Password default tiap kota: <code>1234</code> (bisa diatur di menu <strong>Database Kota & Password</strong>)
                </div>

                <button type="submit" class="bo-btn-primary login-submit-btn">Masuk ke Aplikasi</button>
            </form>

            <div class="login-quick-list">
                <div class="login-quick-label">Pilih Cepat Nama Kota:</div>
                <div class="login-quick-chips" id="quickBranchChips">
                    <button type="button" class="quick-branch-btn" data-branch="Jakarta">Jakarta</button>
                    <button type="button" class="quick-branch-btn" data-branch="Cikampek">Cikampek</button>
                    <button type="button" class="quick-branch-btn" data-branch="Karawang">Karawang</button>
                    <button type="button" class="quick-branch-btn" data-branch="Sipresso">Sipresso</button>
                    <button type="button" class="quick-branch-btn" data-branch="Bogor">Bogor</button>
                </div>
            </div>
        </div>
    </div>



    <!-- Hidden shell stub so shared DOM helpers in app.js never fail on login.php -->
    <div id="appShell" class="bo-shell hidden" aria-hidden="true">
        <aside id="boSidebar" class="bo-sidebar"></aside>
        <div class="bo-main-wrap">
            <header class="bo-topbar">
                <span id="pageTitle"></span>
                <span id="pageBreadcrumb"></span>
                <input type="text" id="globalSearch" class="hidden">
                <span id="statusLogText"></span>
            </header>
            <main class="bo-content">
                <section id="viewDashboard" class="bo-view hidden"><div id="kpiTotalItems"></div><div id="kpiSafeItems"></div><div id="kpiLowItems"></div><div id="kpiActiveShipments"></div><div id="kpiShippedUnits"></div><div id="categoryFilterChips"></div><div id="fijisProductGrid"></div></section>
                <section id="viewStockForm" class="bo-view hidden"><form id="stockMutationForm"><input id="inpNama"><datalist id="namaList"></datalist><input id="inpQty"><label id="lblQty"></label><input id="inpMinStok"><input id="inpTanggalMutasi"><select id="inpKategori"></select><input id="inpCatatan"><button id="btnSubmitIn"></button><button id="btnSubmitOut"></button></form></section>
                <section id="viewOpname" class="bo-view hidden"><input type="checkbox" id="chkSyncOpnameToSystem"><button id="btnSaveOpname"></button><div id="opnameGrid"></div></section>
                <section id="viewStockInReport" class="bo-view hidden"><input id="filterMonthIn"><button id="btnDownloadCombinedStockInPdf"></button><tbody id="stockInReportBody"></tbody></section>
                <section id="viewStockOutReport" class="bo-view hidden"><input id="filterMonthOut"><button id="btnDownloadCombinedStockOutPdf"></button><tbody id="stockOutReportBody"></tbody></section>
                <section id="viewShipment" class="bo-view hidden"><form id="shipmentForm"><input id="shipNoSurat"><input id="shipTujuan"><input id="shipTanggal"><input id="shipKurir"><select id="shipItemSelect"></select><input id="shipItemQty"><div id="shipStockPreview"></div><button id="btnAddShipItem"></button><tbody id="shipDraftBody"></tbody><input id="shipCatatan"></form></section>
                <section id="viewShipmentReport" class="bo-view hidden"><input id="filterShipDate"><select id="filterShipStatus"></select><tbody id="shipmentReportBody"></tbody></section>
                <section id="viewInventoryTableSection" class="bo-panel hidden"><button id="btnDownloadCombinedInventoryPdf"></button><button id="btnEditSelected"></button><button id="btnShipSelected"></button><button id="btnDeleteSelected"></button><tbody id="inventoryTableBody"></tbody></section>
                <section id="viewCityDatabase" class="bo-view hidden"><form id="cityDbForm"><input id="cityDbName"><input id="cityDbCode"><input id="cityDbDefaultUser"><input id="cityDbPassword"><button id="btnSaveCityDb"></button><button id="btnClearCityDbForm"></button></form><button id="btnExportCityDbJson"></button><input type="file" id="importCityDbFile"><tbody id="cityDatabaseTableBody"></tbody></section>
            </main>
        </div>
    </div>

    <script src="app.js"></script>
    <script>
    (function() {
        const loginFormNode = document.getElementById("branchLoginForm");
        if (!loginFormNode) return;
        loginFormNode.addEventListener("submit", function(e) {
            e.preventDefault();
            e.stopImmediatePropagation();
            const branch = document.getElementById("loginCabang")?.value || "Jakarta";
            const rec = typeof getCityRecord === "function" ? getCityRecord(branch) : null;
            const user = (document.getElementById("loginUser")?.value || "").trim() || (rec ? rec.defaultUser : `admin.${branch.toLowerCase()}`);
            const pass = (document.getElementById("loginPass")?.value || "").trim();
            const expected = rec ? String(rec.password) : ((typeof BRANCH_PASSWORDS !== "undefined" && BRANCH_PASSWORDS[branch]) || "1234");
            if (pass !== expected) {
                alert(`Password login salah untuk kota ${branch}. Password database: ${expected}`);
                return;
            }
            const sess = { branch, user, loginAt: new Date().toISOString() };
            localStorage.setItem("fijis_bo_session_v9", JSON.stringify(sess));
            window.location.href = "index.html";
        }, true);
    })();
    </script>
</body>
</html>
