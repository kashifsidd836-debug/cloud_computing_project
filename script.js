// BiteRush interactive features
const products = {
  smash: { name: "Classic Smash Burger", price: 850 },
  fries: { name: "Loaded French Fries", price: 450 },
  chickenburger: { name: "Crunchy Chicken Burger", price: 750 },
  wings: { name: "Spicy BBQ Wings", price: 690 },
  zinger: { name: "Zinger Stack Burger", price: 790 },
  nuggets: { name: "Crispy Chicken Nuggets", price: 520 },
  cola: { name: "Chilled Cola", price: 180 },
  shake: { name: "Chocolate Milkshake", price: 390 }
};

const CART_KEY = "biterush-cart-v1";
let cart = loadCart();
let toastTimer;

const $ = (selector) => document.querySelector(selector);
const money = (amount) => `Rs. ${amount.toLocaleString("en-PK")}`;

function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY) || "{}");
    return Object.fromEntries(
      Object.entries(saved).filter(([id, qty]) => products[id] && Number.isInteger(qty) && qty > 0)
    );
  } catch {
    return {};
  }
}

function saveCart() {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2100);
}

function cartQuantity() {
  return Object.values(cart).reduce((sum, qty) => sum + qty, 0);
}

function addToCart(id) {
  if (!products[id]) return;
  cart[id] = (cart[id] || 0) + 1;
  saveCart();
  renderCart();
  showToast(`${products[id].name} added to your cart`);
}

function changeQuantity(id, amount) {
  if (!products[id]) return;
  cart[id] = (cart[id] || 0) + amount;
  if (cart[id] <= 0) delete cart[id];
  saveCart();
  renderCart();
}

function renderCart() {
  const count = cartQuantity();
  $("#cartCount").textContent = count;
  const entries = Object.entries(cart);
  const itemsContainer = $("#cartItems");

  if (!entries.length) {
    itemsContainer.innerHTML = '<div class="cart-empty">Your cart is empty.<br><span>Add something delicious!</span></div>';
  } else {
    itemsContainer.innerHTML = entries.map(([id, qty]) => {
      const item = products[id];
      return `<div class="cart-line">
        <div><h3>${item.name}</h3><small>${money(item.price)} each · ${money(item.price * qty)}</small></div>
        <div class="quantity-controls">
          <button type="button" data-quantity="${id}" data-change="-1" aria-label="Remove one ${item.name}">−</button>
          <b>${qty}</b>
          <button type="button" data-quantity="${id}" data-change="1" aria-label="Add one ${item.name}">+</button>
        </div>
      </div>`;
    }).join("");
  }

  const subtotal = entries.reduce((sum, [id, qty]) => sum + products[id].price * qty, 0);
  const delivery = subtotal === 0 || subtotal >= 2000 ? 0 : 150;
  $("#cartSubtotal").textContent = money(subtotal);
  $("#deliveryFee").textContent = delivery === 0 && subtotal > 0 ? "FREE" : money(delivery);
  $("#cartTotal").textContent = money(subtotal + delivery);
  $("#checkoutButton").disabled = subtotal === 0;
}

function openCart() {
  $("#cartDrawer").classList.add("open");
  $("#cartOverlay").classList.add("show");
  $("#cartDrawer").setAttribute("aria-hidden", "false");
  document.body.classList.add("no-scroll");
  $("#cartClose").focus();
}

function closeCart() {
  $("#cartDrawer").classList.remove("open");
  $("#cartOverlay").classList.remove("show");
  $("#cartDrawer").setAttribute("aria-hidden", "true");
  document.body.classList.remove("no-scroll");
}

function filterMenu() {
  const query = $("#menuSearch").value.trim().toLowerCase();
  const activeCategory = $(".filter.active")?.dataset.category || "all";
  let visible = 0;

  document.querySelectorAll(".food-card").forEach((card) => {
    const matchesText = card.dataset.name.toLowerCase().includes(query);
    const matchesCategory = activeCategory === "all" || card.dataset.category === activeCategory;
    const show = matchesText && matchesCategory;
    card.hidden = !show;
    if (show) visible++;
  });
  $("#emptyState").hidden = visible !== 0;
}

document.addEventListener("click", (event) => {
  const addButton = event.target.closest("[data-add]");
  if (addButton) addToCart(addButton.dataset.add);

  const quantityButton = event.target.closest("[data-quantity]");
  if (quantityButton) changeQuantity(quantityButton.dataset.quantity, Number(quantityButton.dataset.change));

  const filterButton = event.target.closest(".filter");
  if (filterButton) {
    document.querySelectorAll(".filter").forEach((button) => button.classList.remove("active"));
    filterButton.classList.add("active");
    filterMenu();
  }
});

$("#menuSearch").addEventListener("input", filterMenu);
$("#cartOpen").addEventListener("click", openCart);
$("#cartClose").addEventListener("click", closeCart);
$("#cartOverlay").addEventListener("click", closeCart);

$("#menuToggle").addEventListener("click", () => {
  const nav = $("#navLinks");
  const isOpen = nav.classList.toggle("open");
  $("#menuToggle").setAttribute("aria-expanded", String(isOpen));
  $("#menuToggle").setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
  $("#menuToggle").textContent = isOpen ? "✕" : "☰";
});

$("#navLinks").addEventListener("click", (event) => {
  if (event.target.closest("a")) {
    $("#navLinks").classList.remove("open");
    $("#menuToggle").setAttribute("aria-expanded", "false");
    $("#menuToggle").textContent = "☰";
  }
});

$("#checkoutButton").addEventListener("click", () => {
  closeCart();
  $("#checkoutModal").classList.add("show");
  $("#checkoutModal").setAttribute("aria-hidden", "false");
  document.body.classList.add("no-scroll");
  $("#checkoutModal input").focus();
});

function closeCheckout() {
  $("#checkoutModal").classList.remove("show");
  $("#checkoutModal").setAttribute("aria-hidden", "true");
  document.body.classList.remove("no-scroll");
}
$("#checkoutClose").addEventListener("click", closeCheckout);
$("#checkoutModal").addEventListener("click", (event) => {
  if (event.target === $("#checkoutModal")) closeCheckout();
});

$("#checkoutForm").addEventListener("submit", (event) => {
  event.preventDefault();
  if (!event.currentTarget.reportValidity()) return;

  const formData = new FormData(event.currentTarget);
  const orderLines = Object.entries(cart).map(([id, qty]) => `${products[id].name} x${qty}`);
  const subtotal = Object.entries(cart).reduce((sum, [id, qty]) => sum + products[id].price * qty, 0);
  const delivery = subtotal === 0 || subtotal >= 2000 ? 0 : 150;
  const order = {
    customer: Object.fromEntries(formData.entries()),
    items: orderLines,
    total: subtotal + delivery,
    createdAt: new Date().toISOString()
  };

  // Demo only: no order is sent to a restaurant or payment provider.
  console.info("BiteRush demo order:", order);
  cart = {};
  saveCart();
  renderCart();
  event.currentTarget.reset();
  closeCheckout();
  showToast("Demo order prepared! Connect a backend to receive real orders.");
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeCart();
    closeCheckout();
    $("#navLinks").classList.remove("open");
    $("#menuToggle").setAttribute("aria-expanded", "false");
    $("#menuToggle").textContent = "☰";
  }
});

$("#year").textContent = new Date().getFullYear();
renderCart();

// Subtle pointer-driven 3D tilt for menu cards (disabled on touch devices).
if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
  document.querySelectorAll(".food-card").forEach((card) => {
    card.addEventListener("pointermove", (event) => {
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;
      card.style.setProperty("--tilt-y", `${(x - 0.5) * 7}deg`);
      card.style.setProperty("--tilt-x", `${(0.5 - y) * 7}deg`);
    });
    card.addEventListener("pointerleave", () => {
      card.style.setProperty("--tilt-x", "0deg");
      card.style.setProperty("--tilt-y", "0deg");
    });
  });
}
