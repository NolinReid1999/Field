(() => {
  const root = document.documentElement;
  const themeToggleTop = document.getElementById("themeToggleTop");
  const themeToggleBottom = document.getElementById("themeToggleBottom");

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    if (themeToggleBottom) {
      themeToggleBottom.textContent = theme === "dark" ? "切换浅色纸面" : "切换深色蓝图";
    }
    try { localStorage.setItem("field-web-theme", theme); } catch (_) {}
  }

  let initialTheme = "light";
  try {
    const saved = localStorage.getItem("field-web-theme");
    if (saved === "light" || saved === "dark") initialTheme = saved;
  } catch (_) {}
  applyTheme(initialTheme);

  const toggleTheme = () => {
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
  };
  themeToggleTop?.addEventListener("click", toggleTheme);
  themeToggleBottom?.addEventListener("click", toggleTheme);

  // Download Dropdown Menus
  const dlWraps = Array.from(document.querySelectorAll(".dl-wrap"));
  function closeDlMenus() {
    dlWraps.forEach((wrap) => {
      wrap.classList.remove("is-open");
      const trigger = wrap.querySelector(".dl-trigger");
      if (trigger) trigger.setAttribute("aria-expanded", "false");
    });
  }
  dlWraps.forEach((wrap) => {
    const trigger = wrap.querySelector(".dl-trigger");
    if (!trigger) return;
    trigger.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = !wrap.classList.contains("is-open");
      closeDlMenus();
      if (willOpen) {
        wrap.classList.add("is-open");
        trigger.setAttribute("aria-expanded", "true");
      }
    });
    wrap.querySelectorAll('a[role="menuitem"]').forEach((a) => a.addEventListener("click", (e) => {
      if (a.classList.contains("is-pending")) {
        e.preventDefault();
        return;
      }
      closeDlMenus();
    }));
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".dl-wrap")) closeDlMenus();
  });

  // =========================================================================
  // DYNAMIC GITHUB RELEASES DIRECT-DOWNLOAD RESOLVER (.dmg / .exe by suffix)
  // =========================================================================
  (function resolveLatestDownloads() {
    const macLink = document.querySelector('[data-direct-download="macos"]');
    const macMeta = document.querySelector('[data-direct-meta="macos"]');
    const winLink = document.querySelector('[data-direct-download="windows"]');
    const winMeta = document.querySelector('[data-direct-meta="windows"]');
    if (!macLink && !winLink) return;

    const API_URL = "https://api.github.com/repos/NolinReid1999/Field/releases?per_page=10";
    const CACHE_KEY = "field-gh-releases-v1";
    const CACHE_TTL_MS = 5 * 60 * 1000;

    function pickAsset(releases, ext, preferTokens) {
      for (const rel of releases) {
        if (!rel || rel.draft || rel.prerelease || !Array.isArray(rel.assets)) continue;
        const matches = rel.assets.filter(
          (a) => a && typeof a.name === "string" && typeof a.browser_download_url === "string" &&
            a.name.toLowerCase().endsWith(ext)
        );
        if (!matches.length) continue;
        matches.sort((a, b) => {
          const score = (n) => preferTokens.reduce((s, tok, i) => s + (n.toLowerCase().includes(tok) ? (preferTokens.length - i) : 0), 0);
          return score(b.name) - score(a.name);
        });
        return { tag: rel.tag_name || "", asset: matches[0] };
      }
      return null;
    }

    function applyReleases(releases) {
      if (!Array.isArray(releases)) return;
      const published = releases.filter((r) => r && !r.draft && !r.prerelease);
      if (!published.length) return;

      const mac = pickAsset(published, ".dmg", ["arm64", "apple", "mac"]);
      if (mac && macLink) {
        macLink.href = mac.asset.browser_download_url;
        macLink.title = `直接下载 ${mac.asset.name}`;
        if (macMeta) {
          macMeta.textContent = mac.tag ? `${mac.tag} · Apple Silicon .dmg ↓` : "Apple Silicon .dmg ↓";
        }
      }

      const win = pickAsset(published, ".exe", ["setup", "x64", "win"]);
      if (win && winLink) {
        winLink.href = win.asset.browser_download_url;
        winLink.title = `直接下载 ${win.asset.name}`;
        if (winMeta) {
          winMeta.textContent = win.tag ? `${win.tag} · Windows x64 .exe ↓` : "Windows x64 .exe ↓";
        }
      }

      function compareSemver(a, b) {
        const pa = String(a || "").replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
        const pb = String(b || "").replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
        const len = Math.max(pa.length, pb.length);
        for (let i = 0; i < len; i++) {
          const d = (pa[i] || 0) - (pb[i] || 0);
          if (d !== 0) return d;
        }
        return 0;
      }

      const latestTag = published[0]?.tag_name;
      if (latestTag) {
        const cleanTag = latestTag.replace(/^v/i, "");
        document.querySelectorAll("[data-latest-version]").forEach((el) => {
          const currentVer = (el.textContent || "").trim().replace(/^v/i, "");
          if (currentVer && compareSemver(cleanTag, currentVer) < 0) return;
          const fmt = el.getAttribute("data-latest-version");
          if (fmt === "upper") el.textContent = `V${cleanTag}`;
          else if (fmt === "lower") el.textContent = `v${cleanTag}`;
        });
      }
    }

    try {
      const cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || "null");
      if (cached && Date.now() - cached.ts < CACHE_TTL_MS && Array.isArray(cached.data)) {
        applyReleases(cached.data);
        return;
      }
    } catch (_) {}

    fetch(API_URL, { headers: { Accept: "application/vnd.github+json" } })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!Array.isArray(data)) return;
        applyReleases(data);
        try {
          sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data }));
        } catch (_) {}
      })
      .catch(() => {
        // Graceful fallback: keep default href pointing to /releases/latest
      });
  })();

  // =========================================================================
  // 03 / UNIFIED INTERACTIVE FIELD WINDOW (Exact Pixel-Calibrated Hitboxes)
  // =========================================================================
  const SIDEBAR_PAGES = [
    {
      id: "scope", group: "scope", title: "采集模式",
      src: "./assets/screens/01-scope.webp",
      desc: "实时连接 PicoScope 示波器或离线回放波形，3×2 卡片整合通道、时基、逐位步进、二阶低通与处理，支持单/双通道快捷发送至各拟合页。",
      box: { left: 0.9434, top: 19.6237, width: 12.9204, height: 3.4274 }
    },
    {
      id: "library", group: "scope", title: "本地模式",
      src: "./assets/screens/02-library.webp",
      desc: "管理本工程全部 CSV 波形（单文件支持 210 万点），支持导入向导、多列 X/Y 轴指定、按分组归档、按日/按月筛选及 CurvePlot 多列双向联动。",
      box: { left: 0.9434, top: 23.1183, width: 12.9204, height: 3.4274 }
    },
    {
      id: "arc", group: "scope", title: "ARC Calculator",
      src: "./assets/screens/03b-arc-single.webp",
      desc: "内置离线 Python / ARC 里德堡原子计算器与实验单位换算器，点击顶部 6 个标签即可直接切换子模块。",
      box: { left: 0.9434, top: 26.6801, width: 12.9204, height: 3.4274 }
    },
    {
      id: "eit", group: "eit", title: "EIT 标定",
      src: "./assets/screens/04-eit.webp",
      desc: "自动或手动双峰洛伦兹拟合，支持跨采样率均值归一与一键全局应用至 Stark shift 及 ATS 场强拟合页。",
      box: { left: 0.9434, top: 34.4758, width: 12.9204, height: 3.4274 }
    },
    {
      id: "stark-cal", group: "eit", title: "Stark shift 标定",
      src: "./assets/screens/05-stark-cal.webp",
      desc: "在波形上手动选取双峰计算 Stark 频差（MHz），关联信号功率并按文件自动分组保存及计算组均值。",
      box: { left: 0.9434, top: 37.9704, width: 12.9204, height: 3.4274 }
    },
    {
      id: "ac-stark", group: "eit", title: "AC-Stark",
      src: "./assets/screens/06-ac-stark.webp",
      desc: "Floquet / Shirley 交流电场 Stark 能级扫描，n/L/j 同行均分且 mⱼ 多选按钮化，支持「同步并取负（红移态）」与可拖拽双行标注。",
      box: { left: 0.9434, top: 41.5323, width: 12.9204, height: 3.4274 }
    },
    {
      id: "dc-stark", group: "eit", title: "DC-Stark",
      src: "./assets/screens/07-dc-stark.webp",
      desc: "静电场 Stark 能级谱计算与二次极化率拟合，支持全列出 mⱼ 单选按钮、红移态同步取负、频移反推静电场与本征态成分查看。",
      box: { left: 0.9434, top: 45.0269, width: 12.9204, height: 3.4274 }
    },
    {
      id: "sin", group: "sin", title: "Sin 正弦拟合",
      src: "./assets/screens/08-sin.webp",
      desc: "默认采用幅值口径执行自动或固定频率正弦曲线拟合，提取幅值/峰峰值/最大值及残差 RMS，按文件分组记录并支持方差统计。",
      box: { left: 0.9434, top: 52.8226, width: 12.9204, height: 3.4274 }
    },
    {
      id: "lowfreq", group: "sin", title: "低频线性标定",
      src: "./assets/screens/09-lowfreq.webp",
      desc: "同步 Sin 拟合读数完成工频（极板电压/间距）或外差单锚点 √W 重标定，支持截距/斜率约束、正反算与 CSV/PNG 导出。",
      box: { left: 0.9434, top: 56.3172, width: 12.9204, height: 3.4274 }
    },
    {
      id: "noise", group: "sin", title: "噪声谱",
      src: "./assets/screens/10-noise.webp",
      desc: "基于 Welch 法计算 ASD、PSD（严格满足 PSD = ASD²）与时域波形，支持 Hz / kHz / MHz 单位切换与多频点实时图上气泡标注。",
      box: { left: 0.9434, top: 59.8790, width: 12.9204, height: 3.4274 }
    },
    {
      id: "sensitivity", group: "sin", title: "灵敏度计算",
      src: "./assets/screens/11-sensitivity.webp",
      desc: "联合 Stark 场强校准 k₁、Sin 电压校准 k₂ 与多频点噪声谱 ASD 自动换算电场灵敏度，支持多单位切换、@ 频率显示与一键复制。",
      box: { left: 0.9434, top: 63.3737, width: 12.9204, height: 3.4274 }
    },
    {
      id: "ats", group: "ats", title: "ATS 场强拟合",
      src: "./assets/screens/12-ats.webp",
      desc: "结合 EIT 标定系数与跃迁偶极矩，自动或手动拟合 Autler-Townes 劈裂并直接换算微波峰值电场强度 E₀（V/m）。",
      box: { left: 0.9434, top: 71.1694, width: 12.9204, height: 3.4274 }
    },
    {
      id: "microwave", group: "ats", title: "微波线性标定",
      src: "./assets/screens/13-microwave.webp",
      desc: "以独立同步快照管理 ATS 场强与 √P 数据点，支持超弱信号（-200 dBm）线性拟合、固定截距/斜率约束、场强反算及结果导出。",
      box: { left: 0.9434, top: 74.6640, width: 12.9204, height: 3.4274 }
    },
    {
      id: "settings", group: "settings", title: "设置",
      src: "./assets/screens/14-settings.webp",
      desc: "统一配置浅色/深色主题、窗口材质、全局线性拟合方式（最小二乘 / 绝对残差 / 双平方）、工程存储路径与采集模式数据来源。",
      box: { left: 0.9434, top: 82.4597, width: 12.9204, height: 3.4274 }
    },
    {
      id: "about", group: "settings", title: "关于",
      src: "./assets/screens/15-about.webp",
      desc: "查看当前版本号、GitHub Releases 在线检查更新与 SHA-256 校验，以及近期各版本的模块级更新日志。",
      box: { left: 0.9434, top: 85.9543, width: 12.9204, height: 3.4274 }
    }
  ];

  const ARC_TABS = [
    {
      id: "arc-calc", title: "ARC · 计算器",
      src: "./assets/screens/03a-arc-calc.webp",
      desc: "实验常用单位换算器：覆盖射频功率/电压（dBm、W、√W、Vrms、Vpp、dBµV）、电场、噪声 ASD/PSD 与光学原子换算。",
      box: { left: 37.1206, top: 4.9731, width: 7.4241, height: 3.2258 }
    },
    {
      id: "arc-single", title: "ARC · 单光子跃迁",
      src: "./assets/screens/03b-arc-single.webp",
      desc: "计算碱金属原子单光子跃迁频率、真空波长、偶极矩 |d|、Rabi 频率与所需激光功率；n/L/j 同行均分，mⱼ 全按钮直选。",
      box: { left: 44.7088, top: 4.9731, width: 7.4241, height: 3.2258 }
    },
    {
      id: "arc-two", title: "ARC · 双光子激发 / EIT",
      src: "./assets/screens/03c-arc-two.webp",
      desc: "三能级阶梯型双光子激发计算：输出有效双光子 Rabi 频率、π 脉冲时长、探测/耦合光频率波长及 AC-Stark 光频移。",
      box: { left: 52.3380, top: 4.9731, width: 7.4241, height: 3.2258 }
    },
    {
      id: "arc-nearby", title: "ARC · 邻近微波 / RF 跃迁",
      src: "./assets/screens/03d-arc-nearby.webp",
      desc: "按频率范围批量检索目标里德堡态附近的微波/射频跃迁，输出径向矩阵元、偶极矩与 AT 灵敏度，mⱼ 支持单行收起/展开。",
      box: { left: 59.9262, top: 4.9731, width: 7.4651, height: 3.2258 }
    },
    {
      id: "arc-pair", title: "ARC · 对态相互作用",
      src: "./assets/screens/03e-arc-pair.webp",
      desc: "里德堡原子对态精确对角化与 C₆ / C₃ 拟合，计算范德华半径、阻塞半径与角度各向异性，支持 CSV/PNG 导出。",
      box: { left: 67.5964, top: 4.9731, width: 7.4241, height: 3.2258 }
    },
    {
      id: "arc-atomic", title: "ARC · 原子属性",
      src: "./assets/screens/03f-arc-atomic.webp",
      desc: "集成寿命与黑体辐射（BBR）、塞曼与超精细能级、波函数电子云切片及蒸汽池热力学四大原子属性工具。",
      box: { left: 75.1846, top: 4.9731, width: 7.4651, height: 3.2258 }
    }
  ];

  const fieldMockup = document.getElementById("fieldMockup");
  const fieldScreenImg = document.getElementById("fieldScreenImg");
  const hotspotLayer = document.getElementById("hotspotLayer");
  const wbStatus = document.getElementById("wbStatus");
  const wbDesc = document.getElementById("wbDesc");
  const mockupHint = document.getElementById("mockupHint");
  const arcSubToolbar = document.getElementById("arcSubToolbar");
  const mobileSelect = document.getElementById("mobilePageSelect");
  const quickGroupBtns = Array.from(document.querySelectorAll("#quickGroupBar .wb-btn"));
  const arcSubBtns = Array.from(document.querySelectorAll("#arcSubToolbar .wb-btn"));

  let activePageIndex = 0;
  let activeArcTabId = "arc-single";
  const preloaded = new Set();

  // Auto-rotation state for left sidebar tabs
  const AUTO_ROTATE_INTERVAL_MS = 3500;
  const CLICK_PAUSE_MS = 5000;
  let autoRotateTimer = null;
  let resumeTimer = null;
  let isPausedByClick = false;

  function updateHintLabel() {
    if (!mockupHint) return;
    const isArc = SIDEBAR_PAGES[activePageIndex]?.id === "arc";
    if (isPausedByClick) {
      mockupHint.textContent = "已暂停自动轮换（5 秒后恢复）";
      mockupHint.classList.add("is-paused");
    } else {
      mockupHint.textContent = isArc
        ? "自动轮换中 · 点击左侧导航或顶部 ARC 标签暂停 5 秒"
        : "自动轮换中 · 点击左侧导航暂停 5 秒";
      mockupHint.classList.remove("is-paused");
    }
  }

  function stopAutoRotateTimer() {
    if (autoRotateTimer !== null) {
      clearInterval(autoRotateTimer);
      autoRotateTimer = null;
    }
  }

  function startAutoRotateTimer() {
    stopAutoRotateTimer();
    autoRotateTimer = setInterval(() => {
      if (document.hidden || isPausedByClick || lightbox?.classList.contains("is-open")) return;
      selectPage(activePageIndex + 1, { fromUser: false });
    }, AUTO_ROTATE_INTERVAL_MS);
  }

  function pauseAutoRotateForClick() {
    isPausedByClick = true;
    stopAutoRotateTimer();
    if (resumeTimer !== null) {
      clearTimeout(resumeTimer);
      resumeTimer = null;
    }
    updateHintLabel();
    resumeTimer = setTimeout(() => {
      resumeTimer = null;
      isPausedByClick = false;
      if (!document.hidden && !lightbox?.classList.contains("is-open")) {
        selectPage(activePageIndex + 1, { fromUser: false });
      } else {
        updateHintLabel();
      }
      startAutoRotateTimer();
    }, CLICK_PAUSE_MS);
  }

  function preloadSrc(src) {
    if (!src || preloaded.has(src)) return;
    preloaded.add(src);
    const img = new Image();
    img.src = src;
  }

  // Build exact pixel-calibrated hotspot buttons right over the screenshot
  const sidebarHotspots = [];
  const arcTabHotspots = [];

  if (hotspotLayer) {
    SIDEBAR_PAGES.forEach((page, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "nav-hotspot";
      btn.style.left = `${page.box.left}%`;
      btn.style.top = `${page.box.top}%`;
      btn.style.width = `${page.box.width}%`;
      btn.style.height = `${page.box.height}%`;
      btn.title = `切换至：${page.title}`;
      btn.setAttribute("aria-label", `切换至 ${page.title}`);
      btn.addEventListener("mouseenter", () => preloadSrc(page.src));
      btn.addEventListener("click", () => selectPage(idx, { fromUser: true }));
      hotspotLayer.appendChild(btn);
      sidebarHotspots.push(btn);

      if (mobileSelect) {
        const opt = document.createElement("option");
        opt.value = String(idx);
        opt.textContent = `${String(idx + 1).padStart(2, "0")} · ${page.title}`;
        mobileSelect.appendChild(opt);
      }
    });

    ARC_TABS.forEach((tab) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "arc-tab-hotspot";
      btn.style.left = `${tab.box.left}%`;
      btn.style.top = `${tab.box.top}%`;
      btn.style.width = `${tab.box.width}%`;
      btn.style.height = `${tab.box.height}%`;
      btn.title = `切换至：${tab.title}`;
      btn.setAttribute("aria-label", `切换至 ${tab.title}`);
      btn.addEventListener("mouseenter", () => preloadSrc(tab.src));
      btn.addEventListener("click", () => selectArcTab(tab.id, { fromUser: true }));
      hotspotLayer.appendChild(btn);
      arcTabHotspots.push({ id: tab.id, el: btn });
    });
  }

  function currentViewInfo() {
    const page = SIDEBAR_PAGES[activePageIndex];
    if (page.id === "arc") {
      const tab = ARC_TABS.find((t) => t.id === activeArcTabId) || ARC_TABS[1];
      return {
        src: tab.src,
        title: tab.title,
        desc: tab.desc,
        indexLabel: `PAGE ${String(activePageIndex + 1).padStart(2, "0")} / ${SIDEBAR_PAGES.length} · ${tab.title}`
      };
    }
    return {
      src: page.src,
      title: page.title,
      desc: page.desc,
      indexLabel: `PAGE ${String(activePageIndex + 1).padStart(2, "0")} / ${SIDEBAR_PAGES.length} · ${page.title}`
    };
  }

  function renderCurrentView() {
    const page = SIDEBAR_PAGES[activePageIndex];
    const info = currentViewInfo();
    const isArc = page.id === "arc";

    if (fieldMockup) fieldMockup.classList.toggle("is-arc-page", isArc);
    if (arcSubToolbar) arcSubToolbar.hidden = !isArc;
    updateHintLabel();

    if (fieldScreenImg) {
      fieldScreenImg.classList.add("is-swapping");
      fieldScreenImg.src = info.src;
      fieldScreenImg.alt = `Field ${info.title}界面截图`;
      requestAnimationFrame(() => fieldScreenImg.classList.remove("is-swapping"));
    }

    if (wbStatus) wbStatus.textContent = info.indexLabel;
    if (wbDesc) wbDesc.textContent = info.desc;
    if (mobileSelect) mobileSelect.value = String(activePageIndex);

    sidebarHotspots.forEach((el, idx) => {
      el.classList.toggle("is-active", idx === activePageIndex);
    });
    quickGroupBtns.forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.jump === page.group);
    });
    arcSubBtns.forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.arcTab === activeArcTabId);
    });
    arcTabHotspots.forEach(({ id, el }) => {
      el.classList.toggle("is-active", id === activeArcTabId);
    });

    // Preload adjacent pages for zero-lag stepping
    const nextIdx = (activePageIndex + 1) % SIDEBAR_PAGES.length;
    const prevIdx = (activePageIndex - 1 + SIDEBAR_PAGES.length) % SIDEBAR_PAGES.length;
    preloadSrc(SIDEBAR_PAGES[nextIdx].src);
    preloadSrc(SIDEBAR_PAGES[prevIdx].src);
    if (isArc) ARC_TABS.forEach((t) => preloadSrc(t.src));
  }

  function selectPage(index, options = {}) {
    activePageIndex = (index + SIDEBAR_PAGES.length) % SIDEBAR_PAGES.length;
    if (options.fromUser) pauseAutoRotateForClick();
    renderCurrentView();
  }

  function selectArcTab(tabId, options = {}) {
    activeArcTabId = tabId;
    const arcIdx = SIDEBAR_PAGES.findIndex((p) => p.id === "arc");
    if (arcIdx >= 0) activePageIndex = arcIdx;
    if (options.fromUser) pauseAutoRotateForClick();
    renderCurrentView();
  }

  // Clicking anywhere on the interactive window also pauses auto-rotation for 5s
  fieldMockup?.addEventListener("click", () => {
    pauseAutoRotateForClick();
  });

  quickGroupBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = SIDEBAR_PAGES.findIndex((p) => p.id === btn.dataset.jump);
      if (idx >= 0) selectPage(idx, { fromUser: true });
    });
  });

  arcSubBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.dataset.arcTab) selectArcTab(btn.dataset.arcTab, { fromUser: true });
    });
  });

  mobileSelect?.addEventListener("change", () => {
    selectPage(Number(mobileSelect.value), { fromUser: true });
  });

  document.getElementById("prevPageBtn")?.addEventListener("click", () => selectPage(activePageIndex - 1, { fromUser: true }));
  document.getElementById("nextPageBtn")?.addEventListener("click", () => selectPage(activePageIndex + 1, { fromUser: true }));

  // Initial render & start auto-rotation
  renderCurrentView();
  startAutoRotateTimer();

  // =========================================================================
  // RIGHT-EDGE VERTICAL DRAFTING RULER
  // =========================================================================
  const rulerNeedle = document.getElementById("rulerNeedle");
  const rulerPct = document.getElementById("rulerPct");
  const rulerLinks = Array.from(document.querySelectorAll(".ruler-link"));
  const sections = rulerLinks
    .map((link) => document.getElementById(link.dataset.section || ""))
    .filter(Boolean);

  function updateRuler() {
    const scrollY = window.scrollY || document.documentElement.scrollTop || 0;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const ratio = Math.min(1, Math.max(0, scrollY / maxScroll));
    const pct = Math.round(ratio * 100);
    const trackH = rulerNeedle?.parentElement?.clientHeight || 140;
    if (rulerNeedle) rulerNeedle.style.top = `${Math.round(ratio * trackH)}px`;
    if (rulerPct) rulerPct.textContent = `${String(pct).padStart(3, "0")}%`;

    let activeId = sections[0]?.id || "overview";
    if (ratio >= 0.96 && sections.length) {
      activeId = sections[sections.length - 1].id;
    } else {
      const probeY = window.innerHeight * 0.38;
      for (const sec of sections) {
        if (sec.getBoundingClientRect().top <= probeY) activeId = sec.id;
      }
    }
    rulerLinks.forEach((link) => {
      link.classList.toggle("is-active", link.dataset.section === activeId);
    });
  }

  window.addEventListener("scroll", updateRuler, { passive: true });
  window.addEventListener("resize", updateRuler, { passive: true });
  updateRuler();

  // =========================================================================
  // LIGHTBOX PREVIEW (Synced with Current Page + Prev/Next)
  // =========================================================================
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxCaption = document.getElementById("lightboxCaption");

  function syncLightbox() {
    const info = currentViewInfo();
    if (lightboxImg) {
      lightboxImg.src = info.src;
      lightboxImg.alt = info.title;
    }
    if (lightboxCaption) lightboxCaption.textContent = info.indexLabel;
  }

  function openLightbox() {
    if (!lightbox) return;
    syncLightbox();
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
  }

  document.getElementById("zoomPageBtn")?.addEventListener("click", openLightbox);
  document.getElementById("lightboxClose")?.addEventListener("click", closeLightbox);
  document.getElementById("lightboxPrev")?.addEventListener("click", () => { selectPage(activePageIndex - 1); syncLightbox(); });
  document.getElementById("lightboxNext")?.addEventListener("click", () => { selectPage(activePageIndex + 1); syncLightbox(); });
  lightbox?.addEventListener("click", (e) => { if (e.target === lightbox) closeLightbox(); });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { closeDlMenus(); closeLightbox(); }
    if (lightbox?.classList.contains("is-open")) {
      if (e.key === "ArrowLeft") { selectPage(activePageIndex - 1); syncLightbox(); }
      if (e.key === "ArrowRight") { selectPage(activePageIndex + 1); syncLightbox(); }
    }
  });
})();
