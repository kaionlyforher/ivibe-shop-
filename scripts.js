(() => {
  "use strict";

  const PRODUCTS = {
    "product1.html": { id: "iphone16", name: "iPhone 16", price: 79990, image: "images/iphone.svg" },
    "product2.html": { id: "macbook-air", name: "MacBook Air", price: 99990, image: "images/macbook.svg" },
    "product3.html": { id: "ipad-air", name: "iPad Air", price: 44990, image: "images/ipad.svg" },
    "product4.html": { id: "airpods", name: "AirPods", price: 12990, image: "images/airpods.svg" },
    "product5.html": { id: "apple-watch", name: "Apple Watch", price: 29990, image: "images/watch.svg" },
    "product6.html": { id: "magic-mouse", name: "Magic Mouse", price: 8990, image: "images/mouse.svg" }
  };
  const CART_KEY = "ivibe-cart-v1";

  const readCart = () => {
    try { return JSON.parse(localStorage.getItem(CART_KEY) || "[]"); }
    catch (_) { return []; }
  };
  const saveCart = cart => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    updateCartCount();
  };
  const money = value => new Intl.NumberFormat("ru-RU").format(value) + " ₽";
  const updateCartCount = () => {
    const count = readCart().reduce((sum, item) => sum + item.qty, 0);
    document.querySelectorAll("[data-cart-count]").forEach(node => node.textContent = count);
    document.querySelectorAll(".cart-link").forEach(link => {
      if (!link.querySelector("[data-cart-count]")) {
        const badge = document.createElement("span");
        badge.className = "cart-count";
        badge.dataset.cartCount = "";
        badge.textContent = count;
        link.append(" ", badge);
      }
    });
  };

  const productFromButton = button => {
    const card = button.closest(".catalog-product");
    if (card) {
      const title = card.querySelector("h2, h3")?.textContent.trim() || "Товар iVIBE";
      const image = card.querySelector("img")?.getAttribute("src") || "";
      const price = Number(card.dataset.price || 0);
      const page = card.querySelector('a[href^="product"]')?.getAttribute("href") || "";
      const known = PRODUCTS[page];
      return { id: known?.id || title.toLowerCase(), name: title, price, image };
    }
    const detail = button.closest(".detail-copy");
    if (detail) {
      const page = location.pathname.split("/").pop();
      const known = PRODUCTS[page];
      if (known) return known;
      const title = detail.querySelector("h1")?.textContent.trim() || "Товар iVIBE";
      const priceText = detail.querySelector(".detail-price")?.textContent || "";
      return { id: title.toLowerCase(), name: title, price: Number(priceText.replace(/\D/g, "")), image: document.querySelector(".detail-image img")?.getAttribute("src") || "" };
    }
    return null;
  };

  document.addEventListener("click", event => {
    const button = event.target.closest(".buy-button, .add-to-cart-button");
    if (!button) return;
    const product = productFromButton(button);
    if (!product || !product.price) return;
    const cart = readCart();
    const existing = cart.find(item => item.id === product.id);
    if (existing) existing.qty += 1;
    else cart.push({ ...product, qty: 1 });
    saveCart(cart);
    const oldText = button.textContent;
    button.textContent = "Добавлено ✓";
    button.setAttribute("aria-live", "polite");
    window.setTimeout(() => { button.textContent = oldText; }, 1300);
  });

  const renderCart = () => {
    const host = document.getElementById("cart-items");
    if (!host) return;
    const empty = document.getElementById("cart-empty");
    const totalNode = document.getElementById("cart-total");
    const cart = readCart();
    host.replaceChildren();
    if (!cart.length) {
      empty.hidden = false;
      totalNode.textContent = money(0);
      return;
    }
    empty.hidden = true;
    let total = 0;
    cart.forEach(item => {
      total += item.price * item.qty;
      const row = document.createElement("div");
      row.className = "cart-item";
      const main = document.createElement("div");
      main.className = "cart-item-main";
      const name = document.createElement("strong");
      name.textContent = item.name;
      const price = document.createElement("span");
      price.textContent = money(item.price) + " за шт.";
      main.append(name, price);
      const controls = document.createElement("div");
      controls.className = "cart-item-controls";
      const quantity = document.createElement("span");
      quantity.textContent = "Количество: " + item.qty;
      const minus = document.createElement("button");
      minus.className = "small-button";
      minus.type = "button";
      minus.textContent = "−";
      minus.setAttribute("aria-label", "Уменьшить количество " + item.name);
      minus.addEventListener("click", () => changeQty(item.id, -1));
      const plus = document.createElement("button");
      plus.className = "small-button";
      plus.type = "button";
      plus.textContent = "+";
      plus.setAttribute("aria-label", "Увеличить количество " + item.name);
      plus.addEventListener("click", () => changeQty(item.id, 1));
      const remove = document.createElement("button");
      remove.className = "remove-item";
      remove.type = "button";
      remove.textContent = "Удалить";
      remove.addEventListener("click", () => saveCart(readCart().filter(x => x.id !== item.id)) || renderCart());
      controls.append(quantity, minus, plus, remove);
      row.append(main, controls);
      host.append(row);
    });
    totalNode.textContent = money(total);
  };
  const changeQty = (id, delta) => {
    const cart = readCart();
    const item = cart.find(x => x.id === id);
    if (!item) return;
    item.qty += delta;
    saveCart(cart.filter(x => x.qty > 0));
    renderCart();
  };

  const applyCatalogControls = () => {
    const grid = document.getElementById("catalog-grid");
    if (!grid) return;
    const form = document.querySelector(".filter-form");
    const cards = Array.from(grid.querySelectorAll(".catalog-product"));
    const params = new URLSearchParams(location.search);
    const query = (params.get("q") || "").trim().toLocaleLowerCase("ru");
    const checkedCategories = form ? Array.from(form.querySelectorAll('input[name="category"]:checked')).map(x => x.value) : [];
    const stock = form?.querySelector('input[name="stock"]:checked')?.value || "all";
    const sort = form?.querySelector("#sort")?.value || params.get("sort") || "default";
    cards.forEach(card => {
      const categoryMatch = !checkedCategories.length || checkedCategories.includes(card.dataset.category);
      const stockMatch = stock === "all" || (stock === "in" && card.dataset.stock === "true") || (stock === "out" && card.dataset.stock !== "true");
      const text = card.textContent.toLocaleLowerCase("ru");
      const queryMatch = !query || text.includes(query);
      card.hidden = !(categoryMatch && stockMatch && queryMatch);
    });
    const visible = cards.filter(card => !card.hidden);
    visible.sort((a, b) => {
      if (sort === "price-asc") return Number(a.dataset.price) - Number(b.dataset.price);
      if (sort === "price-desc") return Number(b.dataset.price) - Number(a.dataset.price);
      if (sort === "name") return a.querySelector("h2, h3").textContent.localeCompare(b.querySelector("h2, h3").textContent, "ru");
      return cards.indexOf(a) - cards.indexOf(b);
    }).forEach(card => grid.append(card));
    const counter = document.querySelector(".catalog-toolbar span");
    if (counter) counter.textContent = "Показано " + visible.length + " из " + cards.length + " товаров";
    let empty = grid.parentElement.querySelector(".empty-state");
    if (!empty) {
      empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = "По выбранным параметрам товары не найдены.";
      grid.after(empty);
    }
    empty.hidden = visible.length > 0;
  };

  const filterForm = document.querySelector(".filter-form");
  if (filterForm) {
    filterForm.addEventListener("submit", event => {
      event.preventDefault();
      applyCatalogControls();
    });
    filterForm.addEventListener("change", applyCatalogControls);
    const params = new URLSearchParams(location.search);
    if (params.get("q")) {
      const search = document.querySelector("#site-search");
      if (search) search.value = params.get("q");
    }
    applyCatalogControls();
  }

  document.querySelectorAll(".header-search").forEach(form => {
    form.addEventListener("submit", event => {
      const input = form.querySelector('input[type="search"]');
      if (input && !input.value.trim()) {
        event.preventDefault();
        input.focus();
      }
    });
  });

  const validateForm = form => {
    const message = form.querySelector(".form-message") || document.getElementById("checkout-message");
    const invalid = form.querySelector(":invalid");
    if (invalid) {
      invalid.focus();
      if (message) message.textContent = invalid.type === "email" ? "Введите корректный адрес электронной почты." : "Проверьте обязательные поля и подтвердите согласие.";
      return false;
    }
    if (message) message.textContent = "";
    return true;
  };

  document.querySelectorAll(".contact-form").forEach(form => {
    form.addEventListener("submit", event => {
      event.preventDefault();
      if (!validateForm(form)) return;
      const data = new FormData(form);
      const body = Array.from(data.entries()).map(([key, value]) => key + ": " + value).join("\n");
      const subject = encodeURIComponent("Обращение с сайта iVIBE");
      const mailBody = encodeURIComponent(body);
      const message = form.querySelector(".form-message");
      if (message) message.textContent = "Данные проверены. Открываем почтовое приложение для отправки обращения.";
      window.location.href = "mailto:ivibe@ivibe.com?subject=" + subject + "&body=" + mailBody;
    });
  });

  const checkout = document.getElementById("checkout-form");
  if (checkout) {
    checkout.addEventListener("submit", event => {
      event.preventDefault();
      if (!validateForm(checkout)) return;
      const cart = readCart();
      if (!cart.length) {
        document.getElementById("checkout-message").textContent = "Сначала добавьте хотя бы один товар в корзину.";
        return;
      }
      const lines = cart.map(item => item.name + " × " + item.qty + " — " + money(item.price * item.qty));
      const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
      const data = new FormData(checkout);
      const details = Array.from(data.entries()).filter(([key]) => key !== "consent").map(([key, value]) => key + ": " + value);
      const body = [...details, "", "Заказ:", ...lines, "", "Итого: " + money(total)].join("\n");
      document.getElementById("checkout-message").textContent = "Форма проверена. Открываем почтовое приложение для отправки заказа.";
      window.location.href = "mailto:ivibe@ivibe.com?subject=" + encodeURIComponent("Заказ iVIBE") + "&body=" + encodeURIComponent(body);
    });
  }

  updateCartCount();
  renderCart();
})();