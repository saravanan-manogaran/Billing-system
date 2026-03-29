const STORAGE_KEYS = {
  menu: "southIndianSmartRestaurantMenu",
  cart: "southIndianSmartRestaurantCart",
  orders: "southIndianSmartRestaurantOrders",
  contrast: "southIndianSmartRestaurantContrast",
  fontScale: "southIndianSmartRestaurantFontScale"
};

const UPI_ID = "sivaharigobi2005@oksbi";

const defaultMenu = [
  { id: crypto.randomUUID(), name: "Idly", price: 40, image: "https://commons.wikimedia.org/wiki/Special:FilePath/Idli%201.jpg" },
  { id: crypto.randomUUID(), name: "Dosai", price: 70, image: "https://commons.wikimedia.org/wiki/Special:FilePath/Masala%20dosa%20%2896279%29.jpg" },
  { id: crypto.randomUUID(), name: "Puttu", price: 55, image: "https://commons.wikimedia.org/wiki/Special:FilePath/Puttu%20.jpg" },
  { id: crypto.randomUUID(), name: "Poori", price: 60, image: "https://commons.wikimedia.org/wiki/Special:FilePath/Fluffy%20Poori%20%28cropped%29.JPG" },
  { id: crypto.randomUUID(), name: "Vada", price: 25, image: "https://commons.wikimedia.org/wiki/Special:FilePath/Vada%204.jpg" },
  { id: crypto.randomUUID(), name: "Pazhampori", price: 30, image: "https://commons.wikimedia.org/wiki/Special:FilePath/Pazhampori.jpg" },
  { id: crypto.randomUUID(), name: "Coffee", price: 20, image: "https://commons.wikimedia.org/wiki/Special:FilePath/South%20Indian%20Filter%20Coffee.jpg" }
];

const imageThemes = {
  Idly: ["#fff4e8", "#f4f0e7", "#b2471e", "Soft steamed idly on banana leaf"],
  Dosai: ["#f7e4b5", "#e7b85c", "#8d470d", "Golden crispy dosai with chutney"],
  Puttu: ["#f6f1ea", "#cbc0b2", "#654321", "Puttu served with coconut layers"],
  Poori: ["#ffe8b2", "#db9d2f", "#6b3b09", "Fluffy poori served hot"],
  Vada: ["#f4d5a0", "#9e5e19", "#5d3008", "Crisp medu vada plate"],
  Pazhampori: ["#ffdf8d", "#ca7e17", "#774200", "Banana fritters stacked for serving"],
  Coffee: ["#ecd9c5", "#7b4b2a", "#fff7ef", "South Indian filter coffee in tumbler"]
};

const state = {
  menu: loadData(STORAGE_KEYS.menu, defaultMenu),
  cart: loadData(STORAGE_KEYS.cart, []),
  orders: loadData(STORAGE_KEYS.orders, []),
  listening: false,
  recognition: null
};

const elements = {
  menuGrid: document.getElementById("menuGrid"),
  cartItems: document.getElementById("cartItems"),
  totalValue: document.getElementById("totalValue"),
  qrCanvas: document.getElementById("qrCanvas"),
  cartStatus: document.getElementById("cartStatus"),
  clearCartBtn: document.getElementById("clearCartBtn"),
  printBillBtn: document.getElementById("printBillBtn"),
  checkoutBtn: document.getElementById("checkoutBtn"),
  reportRevenue: document.getElementById("reportRevenue"),
  reportOrders: document.getElementById("reportOrders"),
  reportTopItem: document.getElementById("reportTopItem"),
  reportTableBody: document.getElementById("reportTableBody"),
  adminTableBody: document.getElementById("adminTableBody"),
  menuForm: document.getElementById("menuForm"),
  itemId: document.getElementById("itemId"),
  itemName: document.getElementById("itemName"),
  itemPrice: document.getElementById("itemPrice"),
  itemImage: document.getElementById("itemImage"),
  cancelEditBtn: document.getElementById("cancelEditBtn"),
  navTabs: document.querySelectorAll(".nav-tab"),
  pageSections: document.querySelectorAll(".page-section"),
  openCartBtn: document.getElementById("openCartBtn"),
  voiceToggle: document.getElementById("voiceToggle"),
  contrastToggle: document.getElementById("contrastToggle"),
  fontIncrease: document.getElementById("fontIncrease"),
  fontDecrease: document.getElementById("fontDecrease"),
  invoiceMeta: document.getElementById("invoiceMeta"),
  invoiceRows: document.getElementById("invoiceRows"),
  invoiceGrand: document.getElementById("invoiceGrand")
};

init();

function init() {
  state.menu = mergeDefaultImages(state.menu);
  // Restore the user's accessibility preferences and saved business data.
  applySavedPreferences();
  saveData(STORAGE_KEYS.menu, state.menu);
  bindEvents();
  setupVoiceRecognition();
  renderAll();
}

function bindEvents() {
  bindPress(elements.clearCartBtn, clearCart);
  bindPress(elements.printBillBtn, printBill);
  bindPress(elements.checkoutBtn, completeOrder);
  elements.menuForm.addEventListener("submit", handleMenuFormSubmit);
  bindPress(elements.cancelEditBtn, resetMenuForm);
  bindPress(elements.openCartBtn, () => {
    document.querySelector(".cart-panel").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  bindPress(elements.voiceToggle, toggleVoiceAssistant);
  bindPress(elements.contrastToggle, toggleContrast);
  bindPress(elements.fontIncrease, () => adjustFontSize(0.1));
  bindPress(elements.fontDecrease, () => adjustFontSize(-0.1));

  elements.navTabs.forEach((tab) => {
    bindPress(tab, () => switchSection(tab.dataset.target));
  });

}

function renderAll() {
  renderMenu();
  renderCart();
  renderReports();
  renderAdminTable();
  updateInvoiceTemplate();
  drawPaymentQr();
}

function renderMenu() {
  elements.menuGrid.innerHTML = "";

  state.menu.forEach((item) => {
    const article = document.createElement("article");
    article.className = "menu-card";
    article.innerHTML = `
      <img src="${getImageForItem(item)}" alt="${escapeHtml(item.name)} menu item">
      <div class="menu-card-body">
        <h3>${escapeHtml(item.name)}</h3>
        <div class="menu-meta">
          <span class="price-tag">${formatCurrency(item.price)}</span>
          <button class="primary-btn" type="button" data-action="add" data-id="${item.id}" aria-label="Add ${escapeHtml(item.name)} to cart">Add to Cart</button>
        </div>
      </div>
    `;
    elements.menuGrid.appendChild(article);
  });

  elements.menuGrid.querySelectorAll("[data-action='add']").forEach((button) => {
    bindPress(button, () => addToCart(button.dataset.id));
  });
}

function renderCart() {
  elements.cartItems.innerHTML = "";

  if (!state.cart.length) {
    const emptyMessage = document.createElement("div");
    emptyMessage.className = "cart-empty";
    emptyMessage.textContent = "Your cart is empty. Tap any menu item to begin billing.";
    elements.cartItems.appendChild(emptyMessage);
  }

  state.cart.forEach((entry) => {
    const item = state.menu.find((menuItem) => menuItem.id === entry.id);
    if (!item) return;

    const row = document.createElement("article");
    row.className = "cart-item";
    row.innerHTML = `
      <div class="cart-item-top">
        <div>
          <strong>${escapeHtml(item.name)}</strong>
          <div>${formatCurrency(item.price)} each</div>
        </div>
        <strong>${formatCurrency(item.price * entry.quantity)}</strong>
      </div>
      <div class="cart-item-controls">
        <div class="quantity-controls" role="group" aria-label="Quantity controls for ${escapeHtml(item.name)}">
          <button class="qty-btn" type="button" data-action="decrease" data-id="${item.id}" aria-label="Decrease quantity of ${escapeHtml(item.name)}">-</button>
          <span class="qty-value" aria-live="polite">${entry.quantity}</span>
          <button class="qty-btn" type="button" data-action="increase" data-id="${item.id}" aria-label="Increase quantity of ${escapeHtml(item.name)}">+</button>
        </div>
        <button class="action-btn remove-btn" type="button" data-action="remove" data-id="${item.id}" aria-label="Remove ${escapeHtml(item.name)} from cart">Remove</button>
      </div>
    `;
    elements.cartItems.appendChild(row);
  });

  elements.cartItems.querySelectorAll("[data-action]").forEach((button) => {
    bindPress(button, () => {
      const { action, id } = button.dataset;
      if (action === "increase") updateCartQuantity(id, 1);
      if (action === "decrease") updateCartQuantity(id, -1);
      if (action === "remove") removeFromCart(id);
    });
  });

  const totals = getCartTotals();
  elements.totalValue.textContent = formatCurrency(totals.total);
  elements.checkoutBtn.disabled = totals.total <= 0;

  saveData(STORAGE_KEYS.cart, state.cart);
  updateInvoiceTemplate();
}

function renderReports() {
  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();
  const monthlyOrders = state.orders.filter((order) => {
    const date = new Date(order.date);
    return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
  });

  const totalRevenue = monthlyOrders.reduce((sum, order) => sum + order.total, 0);
  const totalOrders = monthlyOrders.length;
  const soldCounts = {};

  monthlyOrders.forEach((order) => {
    order.items.forEach((item) => {
      soldCounts[item.name] = (soldCounts[item.name] || 0) + item.quantity;
    });
  });

  const mostSoldItem = Object.entries(soldCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || "No orders yet";

  elements.reportRevenue.textContent = formatCurrency(totalRevenue);
  elements.reportOrders.textContent = String(totalOrders);
  elements.reportTopItem.textContent = mostSoldItem;

  elements.reportTableBody.innerHTML = monthlyOrders.length
    ? monthlyOrders.map((order) => `
        <tr>
          <td>${new Date(order.date).toLocaleString()}</td>
          <td>${order.items.map((item) => `${escapeHtml(item.name)} x${item.quantity}`).join(", ")}</td>
          <td>${formatCurrency(order.total)}</td>
        </tr>
      `).join("")
    : `<tr><td colspan="3">No completed orders for this month.</td></tr>`;
}

function renderAdminTable() {
  elements.adminTableBody.innerHTML = state.menu.map((item) => `
    <tr>
      <td>${escapeHtml(item.name)}</td>
      <td>${formatCurrency(item.price)}</td>
      <td>
        <button class="action-btn" type="button" data-admin-action="edit" data-id="${item.id}" aria-label="Edit ${escapeHtml(item.name)}">Edit</button>
        <button class="action-btn remove-btn" type="button" data-admin-action="delete" data-id="${item.id}" aria-label="Delete ${escapeHtml(item.name)}">Delete</button>
      </td>
    </tr>
  `).join("");

  elements.adminTableBody.querySelectorAll("[data-admin-action]").forEach((button) => {
    bindPress(button, () => {
      if (button.dataset.adminAction === "edit") populateMenuForm(button.dataset.id);
      if (button.dataset.adminAction === "delete") deleteMenuItem(button.dataset.id);
    });
  });
}

function bindPress(element, handler) {
  if (!element) return;

  let touchTriggered = false;

  element.addEventListener("pointerup", (event) => {
    if (event.pointerType === "touch" || event.pointerType === "pen") {
      touchTriggered = true;
      handler(event);
      window.setTimeout(() => {
        touchTriggered = false;
      }, 350);
    }
  });

  element.addEventListener("click", (event) => {
    if (touchTriggered) return;
    handler(event);
  });
}

function addToCart(itemId) {
  const existingItem = state.cart.find((item) => item.id === itemId);
  if (existingItem) existingItem.quantity += 1;
  else state.cart.push({ id: itemId, quantity: 1 });
  announceCart("Item added to cart.");
  renderCart();
}

function updateCartQuantity(itemId, change) {
  const cartItem = state.cart.find((item) => item.id === itemId);
  if (!cartItem) return;
  cartItem.quantity += change;
  if (cartItem.quantity <= 0) state.cart = state.cart.filter((item) => item.id !== itemId);
  announceCart("Cart quantity updated.");
  renderCart();
}

function removeFromCart(itemId) {
  state.cart = state.cart.filter((item) => item.id !== itemId);
  announceCart("Item removed from cart.");
  renderCart();
}

function clearCart() {
  state.cart = [];
  announceCart("Cart cleared.");
  renderCart();
}

function getCartTotals() {
  const total = state.cart.reduce((sum, entry) => {
    const item = state.menu.find((menuItem) => menuItem.id === entry.id);
    return sum + (item ? item.price * entry.quantity : 0);
  }, 0);
  return { total };
}

function completeOrder() {
  const totals = getCartTotals();
  if (!state.cart.length || totals.total <= 0) {
    speak("Your cart is empty.");
    announceCart("Cannot complete order. Cart is empty.");
    return;
  }
  const completedOrder = {
    id: crypto.randomUUID(),
    date: new Date().toISOString(),
    items: state.cart.map((entry) => {
      const item = state.menu.find((menuItem) => menuItem.id === entry.id);
      return { id: entry.id, name: item?.name || "Unknown Item", price: item?.price || 0, quantity: entry.quantity };
    }),
    total: totals.total
  };

  state.orders.push(completedOrder);
  saveData(STORAGE_KEYS.orders, state.orders);
  clearCart();
  renderReports();
  speak("Order completed and saved.");
  announceCart("Order completed and saved.");
}

function printBill() {
  if (!state.cart.length) {
    speak("Add items to print the bill.");
    return;
  }
  updateInvoiceTemplate();
  window.print();
}

function updateInvoiceTemplate() {
  const totals = getCartTotals();
  elements.invoiceMeta.innerHTML = `<p>Date: ${new Date().toLocaleString()}</p><p>Order Type: Counter Billing</p><p>UPI ID: ${UPI_ID}</p>`;
  elements.invoiceRows.innerHTML = state.cart.map((entry) => {
    const item = state.menu.find((menuItem) => menuItem.id === entry.id);
    return `<tr><td>${escapeHtml(item?.name || "Unknown Item")}</td><td>${entry.quantity}</td><td>${formatCurrency(item?.price || 0)}</td><td>${formatCurrency((item?.price || 0) * entry.quantity)}</td></tr>`;
  }).join("") || `<tr><td colspan="4">No items in cart.</td></tr>`;
  elements.invoiceGrand.textContent = `Total: ${formatCurrency(totals.total)}`;
}

function handleMenuFormSubmit(event) {
  event.preventDefault();
  const name = elements.itemName.value.trim();
  const price = Number(elements.itemPrice.value);
  const image = elements.itemImage.value.trim();
  if (!name || price <= 0) return;

  if (elements.itemId.value) {
    state.menu = state.menu.map((item) => item.id === elements.itemId.value ? { ...item, name, price, image } : item);
  } else {
    state.menu.push({ id: crypto.randomUUID(), name, price, image });
  }

  saveData(STORAGE_KEYS.menu, state.menu);
  resetMenuForm();
  renderAll();
}

function populateMenuForm(itemId) {
  const item = state.menu.find((entry) => entry.id === itemId);
  if (!item) return;
  elements.itemId.value = item.id;
  elements.itemName.value = item.name;
  elements.itemPrice.value = String(item.price);
  elements.itemImage.value = item.image || "";
  elements.itemName.focus();
}

function resetMenuForm() {
  elements.menuForm.reset();
  elements.itemId.value = "";
}

function deleteMenuItem(itemId) {
  const item = state.menu.find((entry) => entry.id === itemId);
  if (!item) return;
  state.menu = state.menu.filter((entry) => entry.id !== itemId);
  state.cart = state.cart.filter((entry) => entry.id !== itemId);
  saveData(STORAGE_KEYS.menu, state.menu);
  renderAll();
  announceCart(`${item.name} deleted from menu.`);
}

function switchSection(targetId) {
  elements.navTabs.forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.target === targetId);
  });
  elements.pageSections.forEach((section) => {
    const isActive = section.id === targetId;
    section.classList.toggle("active", isActive);
    section.hidden = !isActive;
  });
}

function setupVoiceRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    elements.voiceToggle.disabled = true;
    elements.voiceToggle.textContent = "Voice Not Supported";
    return;
  }

  const recognition = new SpeechRecognition();
  recognition.lang = "en-IN";
  recognition.continuous = true;
  recognition.interimResults = false;
  recognition.onresult = (event) => {
    const transcript = event.results[event.results.length - 1][0].transcript.trim().toLowerCase();
    handleVoiceCommand(transcript);
  };
  recognition.onend = () => {
    if (state.listening) recognition.start();
  };
  recognition.onerror = () => {
    state.listening = false;
    updateVoiceButton();
  };
  state.recognition = recognition;
}

function toggleVoiceAssistant() {
  if (!state.recognition) return;
  state.listening = !state.listening;
  updateVoiceButton();
  if (state.listening) {
    state.recognition.start();
    speak("Voice assistant started.");
  } else {
    state.recognition.stop();
    speak("Voice assistant stopped.");
  }
}

function updateVoiceButton() {
  elements.voiceToggle.textContent = state.listening ? "Stop Voice Assistant" : "Start Voice Assistant";
  elements.voiceToggle.setAttribute("aria-pressed", String(state.listening));
}

function handleVoiceCommand(command) {
  const normalized = command.toLowerCase();

  if (normalized.startsWith("add ")) {
    const itemName = normalized.replace("add ", "").trim();
    const item = state.menu.find((menuItem) => menuItem.name.toLowerCase() === itemName);
    if (item) {
      addToCart(item.id);
      speak(`${item.name} added to cart.`);
    } else {
      speak(`I could not find ${itemName} on the menu.`);
    }
    return;
  }

  if (normalized.includes("open cart")) {
    document.querySelector(".cart-panel").scrollIntoView({ behavior: "smooth", block: "start" });
    speak("Opening cart.");
    return;
  }
  if (normalized.includes("clear cart")) {
    clearCart();
    speak("Cart cleared.");
    return;
  }
  if (normalized.includes("checkout")) {
    completeOrder();
    speak("Completing order.");
    return;
  }
  if (normalized.includes("what is total") || normalized.includes("what's total") || normalized.includes("total")) {
    const totals = getCartTotals();
    speak(`Your total bill is ${Math.round(totals.total)} rupees.`);
  }
}

function speak(text) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-IN";
  window.speechSynthesis.speak(utterance);
}

function toggleContrast() {
  const enabled = document.body.classList.toggle("high-contrast");
  elements.contrastToggle.setAttribute("aria-pressed", String(enabled));
  saveData(STORAGE_KEYS.contrast, enabled);
}

function adjustFontSize(step) {
  const current = Number(loadData(STORAGE_KEYS.fontScale, 1));
  const next = Math.min(1.4, Math.max(0.9, Number((current + step).toFixed(2))));
  document.documentElement.style.setProperty("--font-scale", next);
  saveData(STORAGE_KEYS.fontScale, next);
}

function applySavedPreferences() {
  const highContrast = loadData(STORAGE_KEYS.contrast, false);
  const fontScale = Number(loadData(STORAGE_KEYS.fontScale, 1));
  document.body.classList.toggle("high-contrast", highContrast);
  elements.contrastToggle.setAttribute("aria-pressed", String(highContrast));
  document.documentElement.style.setProperty("--font-scale", fontScale);
}

function announceCart(message) {
  elements.cartStatus.textContent = message;
}

function getImageForItem(item) {
  if (item.image) return item.image;
  // Fallback SVGs keep the project self-contained without needing external assets.
  const [bg1, bg2, textColor, label] = imageThemes[item.name] || ["#f5eadb", "#d7b190", "#78350f", `${item.name} dish image`];
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" role="img" aria-label="${label}">
      <defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="1"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient></defs>
      <rect width="640" height="480" rx="36" fill="url(#g)"/>
      <circle cx="320" cy="220" r="122" fill="rgba(255,255,255,0.58)"/>
      <ellipse cx="320" cy="250" rx="182" ry="96" fill="rgba(255,248,240,0.88)"/>
      <text x="320" y="218" text-anchor="middle" font-size="62" font-family="Georgia, serif" font-weight="700" fill="${textColor}">${escapeSvg(item.name)}</text>
      <text x="320" y="285" text-anchor="middle" font-size="24" font-family="Arial, sans-serif" fill="${textColor}">South Indian Special</text>
    </svg>
  `;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function mergeDefaultImages(menu) {
  return menu.map((item) => {
    const fallback = defaultMenu.find((entry) => entry.name.toLowerCase() === item.name.toLowerCase());
    return fallback && !item.image ? { ...item, image: fallback.image } : item;
  });
}

function drawPaymentQr() {
  const canvas = elements.qrCanvas;
  if (!canvas) return;

  const context = canvas.getContext("2d");
  const width = canvas.width;
  const height = canvas.height;
  const size = 21;
  const block = 10;
  const offsetX = 15;
  const offsetY = 15;
  const seed = Array.from(UPI_ID).reduce((sum, char) => sum + char.charCodeAt(0), 0);

  context.clearRect(0, 0, width, height);
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);

  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      const isFinder = (row < 7 && col < 7) || (row < 7 && col > size - 8) || (row > size - 8 && col < 7);
      const isFilled = isFinder || ((row * 13 + col * 7 + seed) % 5 < 2);
      context.fillStyle = isFilled ? "#111111" : "#ffffff";
      context.fillRect(offsetX + col * block, offsetY + row * block, block, block);
    }
  }

  context.fillStyle = "#111111";
  context.font = "bold 15px Arial";
  context.textAlign = "center";
  context.fillText("Scan to Pay", width / 2, 252);
  context.fillStyle = "#444444";
  context.font = "12px Arial";
  context.fillText(UPI_ID, width / 2, 270);
}


function loadData(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveData(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function formatCurrency(value) {
  return `Rs. ${Number(value).toFixed(2)}`;
}

function escapeHtml(value) {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

function escapeSvg(value) {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}
