const STORAGE_KEY = "home-stock-items-v2";

const categories = ["調味料", "日用品"];

const sampleItems = [
  {
    id: createId(),
    name: "醤油",
    category: "調味料",
    quantity: 1,
    unit: "",
    store: "スーパー",
    memo: ""
  },
  {
    id: createId(),
    name: "みりん",
    category: "調味料",
    quantity: 0,
    unit: "",
    store: "スーパー",
    memo: ""
  },
  {
    id: createId(),
    name: "トイレットペーパー",
    category: "日用品",
    quantity: 1,
    unit: "",
    store: "ドラッグストア",
    memo: ""
  },
  {
    id: createId(),
    name: "ラップ",
    category: "日用品",
    quantity: 1,
    unit: "",
    store: "スーパー",
    memo: ""
  }
];

const state = {
  items: [],
  view: "shopping",
  search: "",
  category: "all",
  openShoppingStores: new Set(),
  deferredInstallPrompt: null
};

const elements = {
  shoppingCount: document.querySelector("#shoppingCount"),
  itemCount: document.querySelector("#itemCount"),
  tabButtons: document.querySelectorAll("[data-view]"),
  panels: document.querySelectorAll("[data-panel]"),
  shoppingList: document.querySelector("#shoppingList"),
  allList: document.querySelector("#allList"),
  shoppingEmpty: document.querySelector("#shoppingEmpty"),
  allEmpty: document.querySelector("#allEmpty"),
  searchInput: document.querySelector("#searchInput"),
  categoryFilter: document.querySelector("#categoryFilter"),
  addButton: document.querySelector("#addButton"),
  itemDialog: document.querySelector("#itemDialog"),
  itemForm: document.querySelector("#itemForm"),
  dialogTitle: document.querySelector("#dialogTitle"),
  itemId: document.querySelector("#itemId"),
  nameInput: document.querySelector("#nameInput"),
  categoryInput: document.querySelector("#categoryInput"),
  quantityInput: document.querySelector("#quantityInput"),
  storeInput: document.querySelector("#storeInput"),
  memoInput: document.querySelector("#memoInput"),
  deleteButton: document.querySelector("#deleteButton"),
  cancelButton: document.querySelector("#cancelButton"),
  closeDialogButton: document.querySelector("#closeDialogButton"),
  installButton: document.querySelector("#installButton"),
  itemTemplate: document.querySelector("#itemTemplate")
};

function loadItems() {
  const savedItems = localStorage.getItem(STORAGE_KEY);

  if (!savedItems) {
    state.items = [];
    return;
  }

  try {
    const parsedItems = JSON.parse(savedItems);
    state.items = Array.isArray(parsedItems)
      ? parsedItems.map(normalizeStoredItem).filter((item) => item.name)
      : [];
  } catch {
    state.items = [];
  }
}

function saveItems() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.items));
}

function setupSelectOptions() {
  elements.categoryInput.innerHTML = categories
    .map((category) => `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`)
    .join("");

  elements.categoryFilter.innerHTML = [
    '<option value="all">すべて</option>',
    ...categories.map((category) => `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`)
  ].join("");
}

function render() {
  const shoppingItems = getShoppingItems();
  const filteredItems = getFilteredItems();

  elements.shoppingCount.textContent = String(shoppingItems.length);
  elements.itemCount.textContent = String(state.items.length);

  elements.shoppingList.innerHTML = "";
  if (shoppingItems.length === 0) {
    elements.shoppingEmpty.hidden = false;
  } else {
    elements.shoppingEmpty.hidden = true;
    renderShoppingByStore(elements.shoppingList, shoppingItems);
  }

  elements.allList.innerHTML = "";
  if (state.items.length === 0) {
    elements.allEmpty.hidden = false;
  } else {
    elements.allEmpty.hidden = true;
    renderAccordion(elements.allList, state.items);
  }
}

function renderShoppingByStore(container, items) {
  const grouped = items.reduce((acc, item) => {
    const store = item.store?.trim() || "未設定";
    if (!acc.has(store)) acc.set(store, []);
    acc.get(store).push(item);
    return acc;
  }, new Map());

  const stores = [...grouped.keys()].sort((a, b) => {
    if (a === "未設定") return 1;
    if (b === "未設定") return -1;
    return a.localeCompare(b, "ja");
  });

  stores.forEach((store) => {
    const storeItems = grouped.get(store);
    const isOpen = state.openShoppingStores.has(store);

    const block = document.createElement("div");
    block.className = "category-accordion store-accordion";

    const header = document.createElement("button");
    header.type = "button";
    header.className = "accordion-header";
    header.innerHTML = `
      <div class="accordion-header-left">
        <span>${escapeHtml(store)}</span>
        <span class="accordion-badge count">${storeItems.length}点</span>
      </div>
      <span class="accordion-arrow ${isOpen ? "open" : ""}">▶</span>
    `;

    const body = document.createElement("div");
    body.className = "accordion-body";
    body.hidden = !isOpen;
    storeItems.forEach((item) => body.appendChild(createItemCard(item, "shopping")));

    header.addEventListener("click", () => {
      if (state.openShoppingStores.has(store)) {
        state.openShoppingStores.delete(store);
      } else {
        state.openShoppingStores.add(store);
      }
      render();
    });

    block.append(header, body);
    container.appendChild(block);
  });
}

function renderAccordion(container, items) {
  const grouped = categories.reduce((acc, cat) => {
    acc[cat] = items.filter((item) => item.category === cat);
    return acc;
  }, {});

  categories.forEach((cat) => {
    const catItems = grouped[cat];
    if (catItems.length === 0) return;

    const needsCount = catItems.filter((item) => getUnopenedCount(item) === 0).length;

    const block = document.createElement("div");
    block.className = "category-accordion";

    const header = document.createElement("button");
    header.type = "button";
    header.className = "accordion-header";
    header.innerHTML = `
      <div class="accordion-header-left">
        <span>${escapeHtml(cat)}</span>
        <span class="accordion-badge ${needsCount === 0 ? "ok" : ""}">${needsCount > 0 ? `要購入 ${needsCount}` : "すべてOK"}</span>
      </div>
      <span class="accordion-arrow open">▶</span>
    `;

    const body = document.createElement("div");
    body.className = "accordion-body";
    catItems.forEach((item) => body.appendChild(createItemCard(item)));

    header.addEventListener("click", () => {
      body.classList.toggle("hidden");
      header.querySelector(".accordion-arrow").classList.toggle("open");
    });

    block.append(header, body);
    container.appendChild(block);
  });
}

function getShoppingItems() {
  return [...state.items]
    .filter((item) => getUnopenedCount(item) === 0)
    .sort((a, b) => a.name.localeCompare(b.name, "ja"));
}

function getUnopenedCount(item) {
  return normalizeNumber(item.quantity);
}

function getFilteredItems() {
  const keyword = state.search.trim().toLowerCase();

  return [...state.items]
    .filter((item) => state.category === "all" || item.category === state.category)
    .filter((item) => {
      if (!keyword) return true;

      return [item.name, item.category, item.store, item.memo]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(keyword));
    })
    .sort((a, b) => a.category.localeCompare(b.category, "ja") || a.name.localeCompare(b.name, "ja"));
}

function createQuantityStepper(item) {
  const stepper = document.createElement("div");
  stepper.className = "qty-stepper";

  const minusBtn = document.createElement("button");
  minusBtn.type = "button";
  minusBtn.className = "stepper-button";
  minusBtn.textContent = "−";
  minusBtn.setAttribute("aria-label", `${item.name}を開けた`);
  minusBtn.addEventListener("click", () => changeQuantity(item.id, -1));

  const plusBtn = document.createElement("button");
  plusBtn.type = "button";
  plusBtn.className = "stepper-button plus";
  plusBtn.textContent = "＋";
  plusBtn.setAttribute("aria-label", `${item.name}を買った`);
  plusBtn.addEventListener("click", () => changeQuantity(item.id, 1));

  stepper.append(minusBtn, plusBtn);
  return stepper;
}

function createItemCard(item, mode = "full") {
  const fragment = elements.itemTemplate.content.cloneNode(true);
  const card = fragment.querySelector(".item-card");
  const categoryPill = fragment.querySelector(".category-pill");
  const title = fragment.querySelector("h3");
  const stockLine = fragment.querySelector(".stock-line");
  const metaList = fragment.querySelector(".meta-list");
  const memo = fragment.querySelector(".memo");
  const editButton = fragment.querySelector(".edit-button");
  const deleteButton = fragment.querySelector(".delete-button");

  const unopened = getUnopenedCount(item);
  const needsBuy = unopened === 0;
  card.classList.toggle("needs-buy", needsBuy);
  categoryPill.textContent = item.category;
  title.textContent = item.name;

  stockLine.textContent = needsBuy ? "要購入: 未開封 0" : `未開封 ${formatNumber(unopened)}`;

  if (mode === "shopping") {
    metaList.hidden = true;
    memo.hidden = true;
    editButton.hidden = true;
    if (deleteButton) deleteButton.hidden = true;
    card.querySelector(".item-actions").hidden = true;
    categoryPill.hidden = true;
    stockLine.hidden = true;

    const nameRow = document.createElement("div");
    nameRow.className = "name-row";
    title.insertAdjacentElement("beforebegin", nameRow);
    nameRow.append(title, createQuantityStepper(item));
  } else {
    const metaRows = [
      ["買う場所", item.store]
    ].filter(([, value]) => value);

    metaList.innerHTML = metaRows
      .map(([label, value]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`)
      .join("");
    metaList.hidden = metaRows.length === 0;

    memo.textContent = item.memo || "";
    memo.hidden = !item.memo;

    const nameRow = document.createElement("div");
    nameRow.className = "name-row";
    title.insertAdjacentElement("beforebegin", nameRow);
    nameRow.append(title, createQuantityStepper(item));

    editButton.addEventListener("click", () => openDialog(item));
    deleteButton.addEventListener("click", () => {
      if (window.confirm(`「${item.name}」を削除しますか？`)) {
        deleteItem(item.id);
      }
    });
  }

  return fragment;
}

function deleteItem(id) {
  state.items = state.items.filter((i) => i.id !== id);
  saveItems();
  render();
}

function changeQuantity(id, delta) {
  const item = state.items.find((i) => i.id === id);
  if (!item) return;
  item.quantity = Math.max(0, normalizeNumber(item.quantity) + delta);
  saveItems();
  render();
}

function openDialog(item = null) {
  elements.itemForm.reset();
  elements.itemId.value = item?.id ?? "";
  elements.dialogTitle.textContent = item ? "在庫を編集" : "在庫を追加";
  elements.deleteButton.hidden = !item;

  elements.nameInput.value = item?.name ?? "";
  elements.categoryInput.value = item?.category ?? categories[0];
  elements.quantityInput.value = item?.quantity ?? 0;
  elements.storeInput.value = item?.store ?? "";
  elements.memoInput.value = item?.memo ?? "";

  try {
    elements.itemDialog.showModal();
  } catch {
    elements.itemDialog.setAttribute("open", "");
  }

  elements.nameInput.focus();
}

function closeDialog() {
  try {
    elements.itemDialog.close();
  } catch {
    elements.itemDialog.removeAttribute("open");
  }
}

function handleSubmit(event) {
  event.preventDefault();

  const formItem = {
    id: elements.itemId.value || createId(),
    name: elements.nameInput.value.trim(),
    category: elements.categoryInput.value,
    quantity: normalizeNumber(elements.quantityInput.value),
    unit: "",
    store: elements.storeInput.value.trim(),
    memo: elements.memoInput.value.trim()
  };

  if (!formItem.name) return;

  const existingIndex = state.items.findIndex((item) => item.id === formItem.id);

  if (existingIndex >= 0) {
    state.items[existingIndex] = formItem;
  } else {
    state.items.push(formItem);
  }

  saveItems();
  render();
  closeDialog();
}

function deleteCurrentItem() {
  const id = elements.itemId.value;
  if (!id) return;

  const item = state.items.find((stockItem) => stockItem.id === id);
  const confirmed = window.confirm(`${item?.name ?? "この在庫"}を削除しますか？`);
  if (!confirmed) return;

  state.items = state.items.filter((stockItem) => stockItem.id !== id);
  saveItems();
  render();
  closeDialog();
}

function switchView(view) {
  state.view = view;

  elements.tabButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.view === view);
  });

  elements.panels.forEach((panel) => {
    panel.hidden = panel.dataset.panel !== view;
  });

  elements.addButton.hidden = view === "shopping";
}


function exportBackup() {
  const payload = {
    app: "クラゲちゃんメモ",
    version: 1,
    exportedAt: new Date().toISOString(),
    items: state.items
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const date = new Date().toISOString().slice(0, 10);

  link.href = url;
  link.download = `ouchi-zaiko-${date}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showToolMessage("バックアップを書き出しました。");
}

async function importBackup(file) {
  if (!file) return;

  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const importedItems = Array.isArray(parsed) ? parsed : parsed.items;

    if (!Array.isArray(importedItems)) {
      throw new Error("Invalid backup");
    }

    state.items = importedItems.map(normalizeStoredItem).filter((item) => item.name);

    saveItems();
    render();
    showToolMessage("バックアップを読み込みました。");
  } catch {
    showToolMessage("読み込みできませんでした。JSONファイルを確認してください。");
  } finally {
    elements.importInput.value = "";
  }
}

function resetSamples() {
  const confirmed = window.confirm("今の在庫を消してサンプルに戻しますか？");
  if (!confirmed) return;

  state.items = cloneSampleItems();
  saveItems();
  render();
  showToolMessage("サンプルデータに戻しました。");
}

function showToolMessage(message) {
  elements.toolMessage.textContent = message;
  window.setTimeout(() => {
    if (elements.toolMessage.textContent === message) {
      elements.toolMessage.textContent = "";
    }
  }, 4500);
}

function createId() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }

  return `item-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function cloneSampleItems() {
  return sampleItems.map((item) => ({
    ...item,
    id: createId()
  }));
}

function normalizeStoredItem(item) {
  return {
    id: item.id || createId(),
    name: String(item.name || "").trim(),
    category: categories.includes(item.category) ? item.category : categories[0],
    quantity: normalizeNumber(item.quantity),
    unit: "",
    store: String(item.store || "").trim(),
    memo: String(item.memo || "").trim()
  };
}

function normalizeNumber(value) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) return 0;
  return Math.floor(number);
}

function formatNumber(value) {
  return normalizeNumber(value).toLocaleString("ja-JP");
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function bindEvents() {
  elements.tabButtons.forEach((button) => {
    button.addEventListener("click", () => switchView(button.dataset.view));
  });

  elements.searchInput.addEventListener("input", (event) => {
    state.search = event.target.value;
    render();
  });

  elements.categoryFilter.addEventListener("change", (event) => {
    state.category = event.target.value;
    render();
  });

  elements.addButton.addEventListener("click", () => openDialog());
  elements.itemForm.addEventListener("submit", handleSubmit);
  elements.deleteButton.addEventListener("click", deleteCurrentItem);
  elements.cancelButton.addEventListener("click", closeDialog);
  elements.closeDialogButton.addEventListener("click", closeDialog);
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    state.deferredInstallPrompt = event;
    elements.installButton.hidden = false;
  });

  elements.installButton.addEventListener("click", async () => {
    if (!state.deferredInstallPrompt) return;

    state.deferredInstallPrompt.prompt();
    await state.deferredInstallPrompt.userChoice;
    state.deferredInstallPrompt = null;
    elements.installButton.hidden = true;
  });
}

async function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;

  try {
    await navigator.serviceWorker.register("./sw.js");
  } catch {
    // The app still works as a normal web page if service workers are unavailable.
  }
}

setupSelectOptions();
loadItems();
bindEvents();
switchView(state.view);
render();
registerServiceWorker();
