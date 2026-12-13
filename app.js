(() => {
  // ================= KONFIGURASI SUPABASE =================
  // Isi dengan Project URL & Anon Key dari Supabase Dashboard -> Settings -> API
  const SUPABASE_URL = "https://blkmhjiehgrflxndnjnb.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_DJFN0MOF9xJg2FKAO1ElMQ_dc52HGeS";

  const isSupabaseConfigured =
    SUPABASE_URL.startsWith("http") &&
    !SUPABASE_URL.includes("ISI_DENGAN") &&
    !SUPABASE_ANON_KEY.includes("ISI_DENGAN") &&
    typeof window.supabase !== "undefined";

  const supabaseClient = isSupabaseConfigured
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

  if (!isSupabaseConfigured) {
    console.warn(
      "Supabase belum dikonfigurasi di app.js. Menggunakan localStorage sementara."
    );
  }

  const STORAGE_KEY = "sop_dinas_pangan_data_v1";
  const ADMIN_PASSWORD = "dptph-admin2026";

  const DEFAULT_SOPS = [
    {
      id: "sop-1",
      code: "SOP/UM/001",
      title: "SOP Pengelolaan Surat Masuk dan Keluar",
      category: "Umum",
      date: "2026-01-15",
      description:
        "1. Penerimaan surat masuk oleh petugas tata usaha.\n2. Pencatatan pada buku agenda dan disposisi pimpinan.\n3. Pendistribusian surat kepada bidang terkait.\n4. Pengarsipan dokumen secara fisik dan digital.",
      fileName: "SOP_Surat_Masuk_Keluar.pdf",
      fileDataUrl: "",
      sort_order: 1,
    },
    {
      id: "sop-2",
      code: "SOP/KEU/002",
      title: "SOP Pengajuan dan Pertanggungjawaban SPJ",
      category: "Keuangan",
      date: "2026-02-03",
      description:
        "1. Pelaksana kegiatan menyiapkan berkas SPJ lengkap.\n2. Verifikasi kelengkapan bukti transaksi oleh bendahara pengeluaran.\n3. Pengesahan oleh Pejabat Penatausahaan Keuangan (PPK).\n4. Pengarsipan laporan keuangan.",
      fileName: "SOP_Pengajuan_SPJ.pdf",
      fileDataUrl: "",
      sort_order: 2,
    },
    {
      id: "sop-3",
      code: "SOP/REN/003",
      title: "SOP Penyusunan Rencana Kerja Tahunan (Renja)",
      category: "Perencanaan",
      date: "2026-02-20",
      description:
        "1. Pengumpulan usulan program dari masing-masing bidang.\n2. Sinkronisasi dengan target kinerja Dinas Pangan, Tanaman Pangan, dan Hortikultura.\n3. Pembahasan dalam forum perangkat daerah.\n4. Penetapan dokumen Renja final.",
      fileName: "SOP_Penyusunan_Renja.pdf",
      fileDataUrl: "",
      sort_order: 3,
    },
  ];

  let sops = [];
  let pegawaiCategory = "Semua";
  let pegawaiQuery = "";
  let adminCategory = "Semua";
  let adminQuery = "";

  // DOM Elements
  const views = {
    login: document.getElementById("login-view"),
    pegawai: document.getElementById("pegawai-view"),
    admin: document.getElementById("admin-view"),
  };

  const btnMasukToggle = document.getElementById("btn-masuk-toggle");
  const roleOptions = document.getElementById("role-options");
  const btnLoginPegawai = document.getElementById("btn-login-pegawai");
  const btnLoginAdmin = document.getElementById("btn-login-admin");
  const btnLogoutPegawai = document.getElementById("btn-logout-pegawai");
  const btnLogoutAdmin = document.getElementById("btn-logout-admin");

  const formAdminLogin = document.getElementById("form-admin-login");
  const adminUsernameInput = document.getElementById("admin-username");
  const adminPasswordInput = document.getElementById("admin-password");
  const adminLoginError = document.getElementById("admin-login-error");

  const pegawaiSearch = document.getElementById("pegawai-search");
  const pegawaiSopList = document.getElementById("pegawai-sop-list");
  const pegawaiEmpty = document.getElementById("pegawai-empty");

  const adminSearch = document.getElementById("admin-search");
  const adminSopTbody = document.getElementById("admin-sop-tbody");
  const adminEmpty = document.getElementById("admin-empty");
  const btnOpenAddModal = document.getElementById("btn-open-add-modal");

  const statTotal = document.getElementById("stat-total");
  const statUmum = document.getElementById("stat-umum");
  const statKeuangan = document.getElementById("stat-keuangan");
  const statPerencanaan = document.getElementById("stat-perencanaan");

  const formSop = document.getElementById("form-sop");
  const formModalTitle = document.getElementById("form-modal-title");
  const sopIdInput = document.getElementById("sop-id");
  const sopCategoryInput = document.getElementById("sop-category");
  const sopFileInput = document.getElementById("sop-file");
  const btnSaveSop = document.getElementById("btn-save-sop");

  let activeBlobUrl = null;

  function revokeActiveBlobUrl() {
    if (activeBlobUrl) {
      URL.revokeObjectURL(activeBlobUrl);
      activeBlobUrl = null;
    }
  }

  function dataUrlToBlobUrl(dataUrl, fileName) {
    try {
      const parts = dataUrl.split(",");
      if (parts.length < 2) return "";
      const meta = parts[0];
      const base64 = parts[1];
      const mimeMatch = meta.match(/data:([^;]+);/i);
      let mimeType = mimeMatch ? mimeMatch[1] : "application/octet-stream";

      const lowerName = (fileName || "").toLowerCase();
      if (mimeType === "application/octet-stream" || !mimeType) {
        if (lowerName.endsWith(".pdf")) mimeType = "application/pdf";
        else if (lowerName.endsWith(".png")) mimeType = "image/png";
        else if (lowerName.endsWith(".jpg") || lowerName.endsWith(".jpeg")) mimeType = "image/jpeg";
        else if (lowerName.endsWith(".webp")) mimeType = "image/webp";
        else if (lowerName.endsWith(".txt")) mimeType = "text/plain";
      }

      const binary = atob(base64);
      const len = binary.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: mimeType });
      return URL.createObjectURL(blob);
    } catch (err) {
      console.error("Gagal memproses file preview:", err);
      return "";
    }
  }

  // ================= DATABASE (SUPABASE / LOCALSTORAGE FALLBACK) =================
  function mapFromDb(row) {
    return {
      id: row.id,
      code: row.code,
      title: row.title,
      category: row.category,
      date: row.date,
      description: row.description,
      fileName: row.file_name || "",
      fileDataUrl: row.file_data_url || "",
      sort_order: row.sort_order ?? 0,
    };
  }

  async function fetchSops() {
    if (supabaseClient) {
      const { data, error } = await supabaseClient
        .from("sops")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true });

      if (error) {
        console.error("Gagal mengambil data dari Supabase:", error);
        alert("Gagal memuat data dari Supabase: " + error.message);
        return;
      }
      sops = (data || []).map(mapFromDb);
      return;
    }

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          sops = parsed;
          return;
        }
      }
    } catch (err) {
      console.error("Gagal membaca localStorage:", err);
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_SOPS));
    sops = [...DEFAULT_SOPS];
  }

  function saveLocalSops() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sops));
  }

  // ================= NAVIGATION & MODALS =================
  function showView(name) {
    Object.values(views).forEach((v) => v.classList.remove("active"));
    views[name].classList.add("active");
    window.scrollTo(0, 0);
  }

  function openModal(id) {
    document.getElementById(id).classList.remove("hidden");
  }

  function closeModal(id) {
    if (id === "modal-sop-detail") {
      const fileIframe = document.getElementById("detail-file-iframe");
      const fileImage = document.getElementById("detail-file-image");
      if (fileIframe) fileIframe.src = "";
      if (fileImage) fileImage.src = "";
      revokeActiveBlobUrl();
    }
    document.getElementById(id).classList.add("hidden");
  }

  document.querySelectorAll("[data-close]").forEach((el) => {
    el.addEventListener("click", () => {
      closeModal(el.getAttribute("data-close"));
    });
  });

  // ================= LOGIN FLOW =================
  btnMasukToggle.addEventListener("click", () => {
    roleOptions.classList.toggle("hidden");
  });

  btnLoginPegawai.addEventListener("click", async () => {
    pegawaiCategory = "Semua";
    pegawaiQuery = "";
    pegawaiSearch.value = "";
    document.querySelectorAll(".tab-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.category === "Semua");
    });
    await fetchSops();
    renderPegawai();
    showView("pegawai");
  });

  btnLoginAdmin.addEventListener("click", () => {
    adminLoginError.classList.add("hidden");
    adminPasswordInput.value = "";
    openModal("modal-admin-login");
    adminPasswordInput.focus();
  });

  formAdminLogin.addEventListener("submit", async (e) => {
    e.preventDefault();
    const password = adminPasswordInput.value.trim();
    if (password === ADMIN_PASSWORD) {
      adminLoginError.classList.add("hidden");
      closeModal("modal-admin-login");
      adminCategory = "Semua";
      adminQuery = "";
      adminSearch.value = "";
      document.querySelectorAll(".admin-tab-btn").forEach((b) => {
        b.classList.toggle("active", b.dataset.category === "Semua");
      });
      await fetchSops();
      renderAdmin();
      showView("admin");
    } else {
      adminLoginError.textContent = "Password salah. Silakan coba lagi.";
      adminLoginError.classList.remove("hidden");
    }
  });

  function logout() {
    roleOptions.classList.add("hidden");
    adminUsernameInput.value = "";
    adminPasswordInput.value = "";
    showView("login");
  }

  btnLogoutPegawai.addEventListener("click", logout);
  btnLogoutAdmin.addEventListener("click", logout);

  // ================= FILTERING =================
  function filterSops(category, query) {
    const q = query.trim().toLowerCase();
    return sops.filter((item) => {
      const matchCat = category === "Semua" || item.category === category;
      const matchQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }

  // ================= PEGAWAI VIEW =================
  function renderPegawai() {
    const filtered = filterSops(pegawaiCategory, pegawaiQuery);
    pegawaiSopList.innerHTML = "";

    if (filtered.length === 0) {
      pegawaiEmpty.classList.remove("hidden");
      return;
    }

    pegawaiEmpty.classList.add("hidden");
    filtered.forEach((sop) => {
      const card = document.createElement("article");
      card.className = "sop-card";
      card.tabIndex = 0;
      card.innerHTML = `
        <div class="sop-card-top">
          <span class="badge">${escapeHtml(sop.category)}</span>
        </div>
        <h3>${escapeHtml(sop.title)}</h3>
        <p>${escapeHtml(sop.description)}</p>
        <div class="sop-card-footer">Klik untuk lihat detail</div>
      `;
      card.addEventListener("click", () => openSopDetail(sop));
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openSopDetail(sop);
        }
      });
      pegawaiSopList.appendChild(card);
    });
  }

  pegawaiSearch.addEventListener("input", (e) => {
    pegawaiQuery = e.target.value;
    renderPegawai();
  });

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      pegawaiCategory = btn.dataset.category;
      renderPegawai();
    });
  });

  // ================= ADMIN VIEW =================
  function renderAdmin() {
    statTotal.textContent = sops.length;
    statUmum.textContent = sops.filter((s) => s.category === "Umum").length;
    statKeuangan.textContent = sops.filter((s) => s.category === "Keuangan").length;
    statPerencanaan.textContent = sops.filter((s) => s.category === "Perencanaan").length;

    const filtered = filterSops(adminCategory, adminQuery);
    adminSopTbody.innerHTML = "";

    if (filtered.length === 0) {
      adminEmpty.classList.remove("hidden");
      return;
    }

    adminEmpty.classList.add("hidden");
    filtered.forEach((sop) => {
      const globalIndex = sops.findIndex((s) => s.id === sop.id);
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td data-label="Urutan">${globalIndex + 1}</td>
        <td data-label="Judul SOP">
          <button type="button" class="sop-title-link" data-action="detail">${escapeHtml(sop.title)}</button>
        </td>
        <td data-label="Kategori"><span class="badge">${escapeHtml(sop.category)}</span></td>
        <td data-label="Tanggal">${escapeHtml(sop.date)}</td>
        <td data-label="Aksi">
          <div class="action-group">
            <button type="button" class="btn btn-outline btn-sm" data-action="up" ${globalIndex === 0 ? "disabled" : ""}>Naik</button>
            <button type="button" class="btn btn-outline btn-sm" data-action="down" ${globalIndex === sops.length - 1 ? "disabled" : ""}>Turun</button>
            <button type="button" class="btn btn-outline btn-sm" data-action="edit">Edit</button>
            <button type="button" class="btn btn-danger btn-sm" data-action="delete">Hapus</button>
          </div>
        </td>
      `;

      tr.querySelector('[data-action="detail"]').addEventListener("click", () => openSopDetail(sop));
      tr.querySelector('[data-action="up"]').addEventListener("click", () => moveSop(globalIndex, -1));
      tr.querySelector('[data-action="down"]').addEventListener("click", () => moveSop(globalIndex, 1));
      tr.querySelector('[data-action="edit"]').addEventListener("click", () => openEditSop(sop));
      tr.querySelector('[data-action="delete"]').addEventListener("click", () => deleteSop(sop));

      adminSopTbody.appendChild(tr);
    });
  }

  adminSearch.addEventListener("input", (e) => {
    adminQuery = e.target.value;
    renderAdmin();
  });

  document.querySelectorAll(".admin-tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".admin-tab-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      adminCategory = btn.dataset.category;
      renderAdmin();
    });
  });

  async function moveSop(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= sops.length) return;

    const currentItem = sops[index];
    const targetItem = sops[target];
    sops[index] = targetItem;
    sops[target] = currentItem;

    if (supabaseClient) {
      await Promise.all([
        supabaseClient.from("sops").update({ sort_order: target }).eq("id", currentItem.id),
        supabaseClient.from("sops").update({ sort_order: index }).eq("id", targetItem.id),
      ]);
      await fetchSops();
    } else {
      saveLocalSops();
    }
    renderAdmin();
  }

  let pendingDeleteId = null;
  const deleteSopName = document.getElementById("delete-sop-name");
  const btnConfirmDelete = document.getElementById("btn-confirm-delete");

  function deleteSop(sop) {
    pendingDeleteId = sop.id;
    deleteSopName.textContent = sop.title || "ini";
    openModal("modal-delete-confirm");
  }

  btnConfirmDelete.addEventListener("click", async () => {
    if (!pendingDeleteId) return;
    const id = pendingDeleteId;
    pendingDeleteId = null;

    if (supabaseClient) {
      const { error } = await supabaseClient.from("sops").delete().eq("id", id);
      if (error) {
        alert("Gagal menghapus dari Supabase: " + error.message);
        return;
      }
      await fetchSops();
    } else {
      sops = sops.filter((s) => s.id !== id);
      saveLocalSops();
    }
    closeModal("modal-delete-confirm");
    renderAdmin();
  });

  // ================= POP-UP DETAIL FILE SOP =================
  function openSopDetail(sop) {
    revokeActiveBlobUrl();
    document.getElementById("detail-category").textContent = sop.category;
    document.getElementById("detail-title").textContent = sop.title;
    document.getElementById("detail-date").textContent = sop.date;
    document.getElementById("detail-filename").textContent = sop.fileName || "Tidak ada lampiran file";
    document.getElementById("detail-description").textContent = sop.description;

    const previewBox = document.getElementById("detail-file-preview");
    const fileInfo = document.getElementById("detail-file-info");
    const openLink = document.getElementById("detail-open-link");
    const downloadLink = document.getElementById("detail-download-link");
    const fileIframe = document.getElementById("detail-file-iframe");
    const fileImage = document.getElementById("detail-file-image");
    const fileFallback = document.getElementById("detail-file-fallback");

    fileIframe.src = "";
    fileIframe.classList.add("hidden");
    fileImage.src = "";
    fileImage.classList.add("hidden");
    fileFallback.classList.add("hidden");
    openLink.classList.add("hidden");

    if (sop.fileDataUrl) {
      fileInfo.textContent = `Lampiran: ${sop.fileName || "dokumen-sop"}`;
      const blobUrl = dataUrlToBlobUrl(sop.fileDataUrl, sop.fileName);
      const fileUrl = blobUrl || sop.fileDataUrl;
      if (blobUrl) activeBlobUrl = blobUrl;

      downloadLink.href = fileUrl;
      downloadLink.setAttribute("download", sop.fileName || "dokumen-sop");
      openLink.href = fileUrl;
      openLink.classList.remove("hidden");

      const lowerName = (sop.fileName || "").toLowerCase();
      const isPdf =
        sop.fileDataUrl.startsWith("data:application/pdf") || lowerName.endsWith(".pdf");
      const isImage =
        sop.fileDataUrl.startsWith("data:image/") ||
        /\.(png|jpe?g|gif|webp)$/i.test(lowerName);
      const isText =
        sop.fileDataUrl.startsWith("data:text/") || lowerName.endsWith(".txt");

      if (isImage) {
        fileImage.src = fileUrl;
        fileImage.classList.remove("hidden");
      } else if (isPdf || isText) {
        fileIframe.src = fileUrl;
        fileIframe.classList.remove("hidden");
      } else {
        fileFallback.classList.remove("hidden");
      }

      previewBox.classList.remove("hidden");
    } else {
      previewBox.classList.add("hidden");
    }

    openModal("modal-sop-detail");
  }

  // ================= TAMBAH / EDIT SOP =================
  btnOpenAddModal.addEventListener("click", () => {
    formModalTitle.textContent = "Tambah File SOP Baru";
    formSop.reset();
    sopIdInput.value = "";
    sopFileInput.required = true;
    openModal("modal-sop-form");
  });

  function openEditSop(sop) {
    formModalTitle.textContent = "Edit File SOP";
    sopIdInput.value = sop.id;
    sopCategoryInput.value = sop.category;
    sopFileInput.value = "";
    sopFileInput.required = false;
    openModal("modal-sop-form");
  }

  formSop.addEventListener("submit", (e) => {
    e.preventDefault();
    const id = sopIdInput.value;
    const file = sopFileInput.files[0];

    if (!id && !file) {
      alert("Silakan pilih file SOP terlebih dahulu.");
      return;
    }

    const saveRecord = async (fileName, fileDataUrl) => {
      try {
        const existing = id ? sops.find((s) => s.id === id) : null;
        const finalFileName = fileName || (existing ? existing.fileName : "");
        const baseTitle = finalFileName
          ? finalFileName.replace(/\.[^/.]+$/, "")
          : "Dokumen SOP";
        const today = new Date().toISOString().split("T")[0];

        const payload = {
          title: baseTitle,
          category: sopCategoryInput.value,
          code: existing ? existing.code : `SOP/${sopCategoryInput.value.slice(0, 3).toUpperCase()}/${String(sops.length + 1).padStart(3, "0")}`,
          date: existing ? existing.date : today,
          description: `Dokumen SOP: ${finalFileName || baseTitle}`,
        };

        if (supabaseClient) {
          if (id) {
            const { error } = await supabaseClient
              .from("sops")
              .update({
                ...payload,
                file_name: fileName || (existing ? existing.fileName : ""),
                file_data_url: fileDataUrl || (existing ? existing.fileDataUrl : ""),
              })
              .eq("id", id);

            if (error) {
              alert("Gagal mengupdate SOP: " + error.message);
              return;
            }
          } else {
            const { error } = await supabaseClient.from("sops").insert({
              ...payload,
              file_name: fileName || "",
              file_data_url: fileDataUrl || "",
              sort_order: sops.length,
            });

            if (error) {
              alert("Gagal menyimpan SOP ke Supabase: " + error.message);
              return;
            }
          }
          await fetchSops();
        } else {
          if (id) {
            const idx = sops.findIndex((s) => s.id === id);
            if (idx !== -1) {
              sops[idx] = {
                ...sops[idx],
                ...payload,
                fileName: fileName || sops[idx].fileName,
                fileDataUrl: fileDataUrl || sops[idx].fileDataUrl,
              };
            }
          } else {
            sops.push({
              id: "sop-" + Date.now(),
              ...payload,
              fileName: fileName || "",
              fileDataUrl: fileDataUrl || "",
              sort_order: sops.length,
            });
          }
          saveLocalSops();
        }

        closeModal("modal-sop-form");
        renderAdmin();
      } finally {
        btnSaveSop.disabled = false;
        btnSaveSop.textContent = "Simpan";
      }
    };

    btnSaveSop.disabled = true;
    btnSaveSop.textContent = "Menyimpan...";

    if (file) {
      const reader = new FileReader();
      reader.onload = () => saveRecord(file.name, reader.result);
      reader.onerror = () => {
        btnSaveSop.disabled = false;
        btnSaveSop.textContent = "Simpan";
        alert("Gagal membaca file yang dipilih.");
      };
      reader.readAsDataURL(file);
    } else {
      saveRecord("", "");
    }
  });

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }
})();
