(function () {
  var PHONE_DISPLAY = "9949190675";
  var WA_BASE = "https://wa.me/919949190675?text=";

  var products = [];
  var filtered = [];
  var activeFilter = "All";
  var currentIndex = 0;
  var selectedPack = "";
  var selectedQty = 1;

  var cardEl = document.getElementById("active-product-card");
  var peekPrevEl = document.getElementById("peek-prev");
  var peekNextEl = document.getElementById("peek-next");
  var arrowPrev = document.getElementById("arrow-prev");
  var arrowNext = document.getElementById("arrow-next");
  var buyBtn = document.getElementById("buy-now-btn");
  var counterEl = document.getElementById("product-counter");
  var jumpEl = document.getElementById("quick-jump");

  var modal = document.getElementById("buy-modal");
  var modalClose = document.getElementById("modal-close");
  var modalSummary = document.getElementById("modal-summary");
  var orderForm = document.getElementById("whatsapp-order-form");
  var feedbackEl = document.getElementById("order-feedback");
  var previewEl = document.getElementById("wa-preview");

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function wrapIndex(idx) {
    if (!filtered.length) return 0;
    return (idx + filtered.length) % filtered.length;
  }

  function activeProduct() {
    return filtered[currentIndex] || filtered[0];
  }

  function renderPeek(el, item, label) {
    if (!el || !item) return;
    el.innerHTML =
      '<img src="' + esc(item.image) + '" alt="" width="120" height="95" />' +
      '<span class="peek-card__label">' + esc(label) + ": " + esc(item.name) + "</span>";
    el.setAttribute("aria-label", label + ": " + item.name);
  }

  function renderStage() {
    var item = activeProduct();
    if (!item || !cardEl) return;

    if (item.packs.indexOf(selectedPack) < 0) {
      selectedPack = item.packs[0] || "500g";
    }

    var prevItem = filtered[wrapIndex(currentIndex - 1)];
    var nextItem = filtered[wrapIndex(currentIndex + 1)];
    renderPeek(peekPrevEl, prevItem, "Prev");
    renderPeek(peekNextEl, nextItem, "Next");

    var stockClass = item.inStock ? "stock-badge" : "stock-badge stock-badge--out";
    var stockText = item.inStock ? "● " + (item.stockLabel || "IN STOCK") : "● OUT OF STOCK";

    cardEl.innerHTML =
      '<div class="product-card__img-box">' +
      '<img src="' + esc(item.image) + '" alt="' + esc(item.name) + '" width="480" height="380" />' +
      "</div>" +
      '<div class="product-card__meta-row">' +
      '<span class="cat-tag">' + esc(item.category) + "</span>" +
      '<span class="' + stockClass + '">' + esc(stockText) + "</span>" +
      "</div>" +
      '<h1 class="product-card__title">' + esc(item.name) + "</h1>" +
      '<p class="product-card__desc">' + esc(item.details) + "</p>" +
      '<div class="pack-row">' +
      '<div class="pack-pills" role="group" aria-label="Pack weight">' +
      item.packs
        .map(function (p) {
          var act = p === selectedPack;
          return '<button type="button" class="pack-chip" data-pack="' + esc(p) + '" aria-pressed="' + act + '">' + esc(p) + "</button>";
        })
        .join("") +
      "</div>" +
      '<div class="qty-stepper" aria-label="Quantity">' +
      '<button type="button" class="qty-btn" id="qty-minus" aria-label="Decrease quantity">−</button>' +
      '<span class="qty-val" id="qty-display">' + selectedQty + "</span>" +
      '<button type="button" class="qty-btn" id="qty-plus" aria-label="Increase quantity">+</button>' +
      "</div></div>";

    buyBtn.disabled = !item.inStock;
    buyBtn.textContent = item.inStock ? "BUY NOW" : "CURRENTLY UNAVAILABLE";
    counterEl.textContent = (currentIndex + 1) + " of " + filtered.length + " · " + item.name;

    jumpEl.innerHTML = filtered
      .map(function (p, idx) {
        return '<button type="button" class="jump-chip" data-jump="' + idx + '" aria-current="' + (idx === currentIndex) + '">' + esc(p.name.split(" ")[0]) + "</button>";
      })
      .join("");

    cardEl.querySelectorAll("button[data-pack]").forEach(function (b) {
      b.addEventListener("click", function () {
        selectedPack = b.getAttribute("data-pack");
        renderStage();
      });
    });

    var qMinus = document.getElementById("qty-minus");
    var qPlus = document.getElementById("qty-plus");
    if (qMinus) {
      qMinus.addEventListener("click", function () {
        if (selectedQty > 1) {
          selectedQty -= 1;
          renderStage();
        }
      });
    }
    if (qPlus) {
      qPlus.addEventListener("click", function () {
        if (selectedQty < 20) {
          selectedQty += 1;
          renderStage();
        }
      });
    }

    jumpEl.querySelectorAll("button[data-jump]").forEach(function (b) {
      b.addEventListener("click", function () {
        goTo(Number(b.getAttribute("data-jump")));
      });
    });
  }

  function goTo(idx) {
    currentIndex = wrapIndex(idx);
    selectedQty = 1;
    selectedPack = "";
    renderStage();
  }

  function buildOrderMessage() {
    var item = activeProduct();
    var name = (document.getElementById("cust-name").value || "").trim() || "[Customer Name]";
    var phone = (document.getElementById("cust-phone").value || "").trim() || "[Phone]";
    var delivery = document.getElementById("cust-delivery").value;
    var note = (document.getElementById("cust-note").value || "").trim();

    return (
      "Assalamu Alaikum M.M. KITAAB GHAR,\n" +
      "New Order Request:\n" +
      "- Item: " + item.name + "\n" +
      "- Pack Size: " + selectedPack + "\n" +
      "- Quantity: " + selectedQty + "\n" +
      "- Option: " + delivery + "\n" +
      "- Customer: " + name + " (" + phone + ")" +
      (note ? "\n- Note: " + note : "")
    );
  }

  function updateOrderPreview() {
    if (previewEl && activeProduct()) {
      previewEl.textContent = buildOrderMessage();
    }
  }

  function openModal() {
    var item = activeProduct();
    if (!item || !modal) return;
    feedbackEl.innerHTML = "";
    modalSummary.innerHTML =
      "<strong>" + esc(item.name) + "</strong> · Pack: <strong>" + esc(selectedPack) + "</strong> · Qty: <strong>" + selectedQty + "</strong>";
    updateOrderPreview();
    modal.hidden = false;
    var nameInput = document.getElementById("cust-name");
    if (nameInput) nameInput.focus();
  }

  function closeModal() {
    if (modal) modal.hidden = true;
    if (buyBtn) buyBtn.focus();
  }

  arrowPrev.addEventListener("click", function () { goTo(currentIndex - 1); });
  arrowNext.addEventListener("click", function () { goTo(currentIndex + 1); });
  peekPrevEl.addEventListener("click", function () { goTo(currentIndex - 1); });
  peekNextEl.addEventListener("click", function () { goTo(currentIndex + 1); });
  buyBtn.addEventListener("click", openModal);
  modalClose.addEventListener("click", closeModal);

  modal.addEventListener("click", function (e) {
    if (e.target === modal) closeModal();
  });

  document.addEventListener("keydown", function (e) {
    if (modal && !modal.hidden) {
      if (e.key === "Escape") closeModal();
      return;
    }
    if (e.key === "ArrowLeft") goTo(currentIndex - 1);
    if (e.key === "ArrowRight") goTo(currentIndex + 1);
  });

  // Touch swipe detection on carousel stage
  var swipeStage = document.getElementById("swipe-stage");
  var touchStartX = 0;
  swipeStage.addEventListener("touchstart", function (e) {
    touchStartX = e.changedTouches[0].clientX;
  }, { passive: true });
  swipeStage.addEventListener("touchend", function (e) {
    var dx = e.changedTouches[0].clientX - touchStartX;
    if (dx > 40) goTo(currentIndex - 1);
    else if (dx < -40) goTo(currentIndex + 1);
  }, { passive: true });

  // Category pill filter
  document.querySelectorAll("#category-filters button[data-filter]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      activeFilter = btn.getAttribute("data-filter");
      document.querySelectorAll("#category-filters button").forEach(function (b) {
        b.setAttribute("aria-pressed", String(b === btn));
      });
      filtered = products.filter(function (p) {
        return activeFilter === "All" || p.category === activeFilter;
      });
      currentIndex = 0;
      selectedQty = 1;
      selectedPack = "";
      renderStage();
    });
  });

  // Live preview updates inside modal
  ["cust-name", "cust-phone", "cust-delivery", "cust-note"].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.addEventListener("input", updateOrderPreview);
    if (el) el.addEventListener("change", updateOrderPreview);
  });

  orderForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var name = document.getElementById("cust-name").value.trim();
    var phone = document.getElementById("cust-phone").value.trim();
    var digits = phone.replace(/\D/g, "");

    if (name.length < 2 || digits.length < 10) {
      feedbackEl.innerHTML = '<div class="form-error">Please enter your name and a valid 10-digit mobile number.</div>';
      return;
    }

    var msg = buildOrderMessage();
    var waUrl = WA_BASE + encodeURIComponent(msg);
    feedbackEl.innerHTML =
      '<div class="form-success">' +
      "<strong>Order ready for WhatsApp!</strong> Tap the button below if WhatsApp did not open automatically:" +
      '<a class="topbar__call" target="_blank" rel="noopener noreferrer" href="' + waUrl + '">Open WhatsApp (' + PHONE_DISPLAY + ") →</a>" +
      "</div>";
    window.open(waUrl, "_blank", "noopener,noreferrer");
  });

  fetch("data/products.json")
    .then(function (r) { return r.json(); })
    .then(function (data) {
      products = data.products || [];
      filtered = products.slice();
      renderStage();
    });
})();
