(function () {
  var PHONE_DISPLAY = "9949190675";
  var WA_BASE = "https://wa.me/919949190675?text=";
  var DEFAULT_HOURS_TEXT = "Contact us for current store hours.";

  var products = [];
  var filtered = [];
  var activeFilter = "All";
  var currentIndex = 0;
  var selectedPack = "";
  var selectedQty = 1;
  var lastDirection = ""; // "next" (slides right-to-left) | "prev" (slides left-to-right)

  var cardEl = document.getElementById("active-product-card");
  var peekPrevEl = document.getElementById("peek-prev");
  var peekNextEl = document.getElementById("peek-next");
  var arrowPrev = document.getElementById("arrow-prev");
  var arrowNext = document.getElementById("arrow-next");
  var buyBtn = document.getElementById("buy-now-btn");
  var activeWaLink = document.getElementById("active-wa-link");
  var counterEl = document.getElementById("product-counter");
  var jumpEl = document.getElementById("quick-jump");
  var gridEl = document.getElementById("products-grid");
  var gridCountEl = document.getElementById("grid-count");
  var hoursEl = document.getElementById("store-hours-text");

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

  function formatPrice(item) {
    if (!item || item.price === null || item.price === undefined || item.price === "") {
      return { text: "Ask for price", hasPrice: false };
    }
    var raw = String(item.price).trim();
    if (!raw) return { text: "Ask for price", hasPrice: false };
    return {
      text: raw.indexOf("₹") === 0 ? raw : "₹" + raw,
      hasPrice: true,
    };
  }

  function buildWhatsAppMessage(item, pack, qty, customer) {
    var priceInfo = formatPrice(item);
    var lines = [
      "Hello M.M. Kitaab Ghar!",
      "",
      "I would like to order:",
      "",
      "Product: " + item.name,
    ];
    if (pack) {
      lines.push("Weight/Unit: " + pack);
    }
    if (priceInfo.hasPrice) {
      lines.push("Price: " + priceInfo.text);
    }
    lines.push("Quantity: " + (qty || 1));

    if (customer) {
      lines.push("");
      lines.push("Option: " + customer.delivery);
      lines.push("Customer: " + customer.name + " (" + customer.phone + ")");
      if (customer.note) lines.push("Note: " + customer.note);
    } else {
      lines.push("");
      lines.push("Please confirm availability and delivery details.");
    }

    return lines.join("\n");
  }

  function buildWhatsAppUrl(item, pack, qty, customer) {
    return WA_BASE + encodeURIComponent(buildWhatsAppMessage(item, pack, qty, customer));
  }

  function wrapIndex(idx) {
    if (!filtered.length) return 0;
    return (idx + filtered.length) % filtered.length;
  }

  function activeProduct() {
    return filtered[currentIndex] || filtered[0];
  }

  function triggerSlideAnimation(direction) {
    if (!cardEl || !direction) return;
    cardEl.classList.remove("slide-from-right", "slide-from-left");
    void cardEl.offsetWidth;
    cardEl.classList.add(direction === "next" ? "slide-from-right" : "slide-from-left");
  }

  function renderPeek(el, item, label) {
    if (!el || !item) return;
    el.innerHTML =
      '<img src="' + esc(item.image) + '" alt="" width="120" height="90" loading="lazy" decoding="async" />' +
      '<span class="peek-card__label">' + esc(label) + ": " + esc(item.name) + "</span>";
    el.setAttribute("aria-label", label + ": " + item.name);
  }

  function bindImageFallback(container, fallbackLabel) {
    if (!container) return;
    container.querySelectorAll("img").forEach(function (img) {
      if (img.dataset.errWired) return;
      img.dataset.errWired = "1";
      img.addEventListener("error", function () {
        var box = document.createElement("div");
        box.className = "img-fallback-box";
        box.textContent = fallbackLabel || img.alt || "M.M. Kitaab Ghar";
        if (img.parentNode) img.parentNode.replaceChild(box, img);
      });
    });
  }

  var cardRevealObserver =
    "IntersectionObserver" in window &&
    !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      ? new IntersectionObserver(
          function (entries, obs) {
            entries.forEach(function (entry) {
              if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight) {
                entry.target.classList.add("is-visible");
                obs.unobserve(entry.target);
              }
            });
          },
          { threshold: 0.05, rootMargin: "120px 0px 0px 0px" }
        )
      : null;

  function renderGrid() {
    if (!gridEl) return;
    if (gridCountEl) {
      gridCountEl.textContent = "Showing " + filtered.length + " " + (activeFilter === "All" ? "available product(s)" : activeFilter.toLowerCase() + " product(s)");
    }

    gridEl.innerHTML = filtered
      .map(function (item) {
        var priceInfo = formatPrice(item);
        var defaultPack = (item.packs && item.packs[0]) || "";
        var stockClass = item.inStock ? "stock-badge" : "stock-badge stock-badge--out";
        var stockText = item.inStock ? "● " + (item.stockLabel || "IN STOCK") : "● OUT OF STOCK";
        var waHref = buildWhatsAppUrl(item, defaultPack, 1);

        return (
          '<article class="grid-card' + (cardRevealObserver ? " is-reveal" : "") + '">' +
          '<div class="grid-card__top">' +
          '<div class="grid-card__img">' +
          '<img src="' + esc(item.image) + '" alt="' + esc(item.alt || item.name) + '" width="640" height="480" loading="lazy" decoding="async" />' +
          "</div>" +
          '<div class="product-card__meta-row">' +
          '<span class="cat-tag">' + esc(item.category) + "</span>" +
          '<span class="' + stockClass + '">' + esc(stockText) + "</span>" +
          "</div>" +
          '<h3 class="grid-card__title">' + esc(item.name) + "</h3>" +
          '<p class="grid-card__desc">' + esc(item.details) + "</p>" +
          '<div class="grid-card__meta">' +
          '<span class="price-tag' + (priceInfo.hasPrice ? "" : " price-tag--ask") + '">' + esc(priceInfo.text) + "</span>" +
          (item.packs && item.packs.length ? '<span class="grid-card__packs">' + esc(item.packs.join(" · ")) + "</span>" : "") +
          "</div>" +
          "</div>" +
          '<div class="grid-card__actions">' +
          '<a class="grid-wa-btn" target="_blank" rel="noopener noreferrer" href="' + waHref + '">Order on WhatsApp →</a>' +
          '<button type="button" class="grid-buy-btn" data-buy-id="' + esc(item.id) + '"' + (item.inStock ? "" : " disabled") + ">Buy Now</button>" +
          "</div>" +
          "</article>"
        );
      })
      .join("");

    gridEl.querySelectorAll(".grid-card").forEach(function (card, idx) {
      var item = filtered[idx];
      bindImageFallback(card, item && item.name);
      if (cardRevealObserver) cardRevealObserver.observe(card);
    });

    gridEl.querySelectorAll("button[data-buy-id]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-buy-id");
        var idx = filtered.findIndex(function (p) { return p.id === id; });
        if (idx >= 0) {
          goTo(idx, "next");
          openModal();
        }
      });
    });
  }

  function renderStage() {
    var item = activeProduct();
    if (!item || !cardEl) return;

    if (item.packs.indexOf(selectedPack) < 0) {
      selectedPack = item.packs[0] || "";
    }

    var prevItem = filtered[wrapIndex(currentIndex - 1)];
    var nextItem = filtered[wrapIndex(currentIndex + 1)];
    renderPeek(peekPrevEl, prevItem, "Prev");
    renderPeek(peekNextEl, nextItem, "Next");

    var stockClass = item.inStock ? "stock-badge" : "stock-badge stock-badge--out";
    var stockText = item.inStock ? "● " + (item.stockLabel || "IN STOCK") : "● OUT OF STOCK";
    var priceInfo = formatPrice(item);

    cardEl.innerHTML =
      '<div class="product-card__img-box">' +
      '<img src="' + esc(item.image) + '" alt="' + esc(item.alt || item.name) + '" width="640" height="480" fetchpriority="high" decoding="async" />' +
      "</div>" +
      '<div class="product-card__meta-row">' +
      '<span class="cat-tag">' + esc(item.category) + "</span>" +
      '<span class="' + stockClass + '">' + esc(stockText) + "</span>" +
      "</div>" +
      '<div class="product-card__head">' +
      '<h2 class="product-card__title">' + esc(item.name) + "</h2>" +
      '<span class="price-tag' + (priceInfo.hasPrice ? "" : " price-tag--ask") + '">' + esc(priceInfo.text) + "</span>" +
      "</div>" +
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
    if (activeWaLink) {
      activeWaLink.href = buildWhatsAppUrl(item, selectedPack, selectedQty);
    }
    counterEl.textContent = (currentIndex + 1) + " of " + filtered.length + " · " + item.name;

    jumpEl.innerHTML = filtered
      .map(function (p, idx) {
        return '<button type="button" class="jump-chip" data-jump="' + idx + '" aria-current="' + (idx === currentIndex) + '">' + esc(p.name.split(" ")[0]) + "</button>";
      })
      .join("");

    cardEl.querySelectorAll("button[data-pack]").forEach(function (b) {
      b.addEventListener("click", function () {
        selectedPack = b.getAttribute("data-pack");
        lastDirection = "";
        renderStage();
      });
    });

    var qMinus = document.getElementById("qty-minus");
    var qPlus = document.getElementById("qty-plus");
    if (qMinus) {
      qMinus.addEventListener("click", function () {
        if (selectedQty > 1) {
          selectedQty -= 1;
          lastDirection = "";
          renderStage();
        }
      });
    }
    if (qPlus) {
      qPlus.addEventListener("click", function () {
        if (selectedQty < 20) {
          selectedQty += 1;
          lastDirection = "";
          renderStage();
        }
      });
    }

    jumpEl.querySelectorAll("button[data-jump]").forEach(function (b) {
      b.addEventListener("click", function () {
        var nextIdx = Number(b.getAttribute("data-jump"));
        goTo(nextIdx, nextIdx >= currentIndex ? "next" : "prev");
      });
    });

    if (lastDirection) {
      triggerSlideAnimation(lastDirection);
      lastDirection = "";
    }
    bindImageFallback(cardEl, item.name);
    bindImageFallback(peekPrevEl, prevItem && prevItem.name);
    bindImageFallback(peekNextEl, nextItem && nextItem.name);
  }

  function goTo(idx, direction) {
    currentIndex = wrapIndex(idx);
    selectedQty = 1;
    selectedPack = "";
    lastDirection = direction || "next";
    renderStage();
  }

  function buildModalOrderMessage() {
    var item = activeProduct();
    var name = (document.getElementById("cust-name").value || "").trim() || "[Customer Name]";
    var phone = (document.getElementById("cust-phone").value || "").trim() || "[Phone]";
    var delivery = document.getElementById("cust-delivery").value;
    var note = (document.getElementById("cust-note").value || "").trim();

    return buildWhatsAppMessage(item, selectedPack, selectedQty, {
      name: name,
      phone: phone,
      delivery: delivery,
      note: note,
    });
  }

  function updateOrderPreview() {
    if (previewEl && activeProduct()) {
      previewEl.textContent = buildModalOrderMessage();
    }
  }

  function openModal() {
    var item = activeProduct();
    if (!item || !modal) return;
    var priceInfo = formatPrice(item);
    feedbackEl.innerHTML = "";
    modalSummary.innerHTML =
      "<strong>" + esc(item.name) + "</strong> · Pack: <strong>" + esc(selectedPack || "Standard") + "</strong> · Qty: <strong>" + selectedQty + "</strong> · " + esc(priceInfo.text);
    updateOrderPreview();
    modal.hidden = false;
    var nameInput = document.getElementById("cust-name");
    if (nameInput) nameInput.focus();
  }

  function closeModal() {
    if (modal) modal.hidden = true;
    if (buyBtn) buyBtn.focus();
  }

  arrowPrev.addEventListener("click", function () { goTo(currentIndex - 1, "prev"); });
  arrowNext.addEventListener("click", function () { goTo(currentIndex + 1, "next"); });
  peekPrevEl.addEventListener("click", function () { goTo(currentIndex - 1, "prev"); });
  peekNextEl.addEventListener("click", function () { goTo(currentIndex + 1, "next"); });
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
    if (e.key === "ArrowLeft") goTo(currentIndex - 1, "prev");
    if (e.key === "ArrowRight") goTo(currentIndex + 1, "next");
  });

  // Touch swipe detection on carousel stage (right-to-left swipe moves to next item)
  var swipeStage = document.getElementById("swipe-stage");
  var touchStartX = 0;
  swipeStage.addEventListener("touchstart", function (e) {
    touchStartX = e.changedTouches[0].clientX;
  }, { passive: true });
  swipeStage.addEventListener("touchend", function (e) {
    var dx = e.changedTouches[0].clientX - touchStartX;
    if (dx > 40) goTo(currentIndex - 1, "prev");
    else if (dx < -40) goTo(currentIndex + 1, "next");
  }, { passive: true });

  // Category pill filter syncs both featured carousel and full grid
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
      lastDirection = "next";
      renderStage();
      renderGrid();
    });
  });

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

    var msg = buildModalOrderMessage();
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
      if (hoursEl) {
        var verifiedHours = data.store && typeof data.store.hours === "string" ? data.store.hours.trim() : "";
        hoursEl.textContent = verifiedHours || DEFAULT_HOURS_TEXT;
      }
      renderStage();
      renderGrid();
    });
})();
