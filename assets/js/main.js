/* في الملعب — سكربت بسيط بدون أي مكتبات */
(function () {
  "use strict";

  /* قائمة الموبايل */
  var toggle = document.querySelector(".nav-toggle");
  var mobileNav = document.getElementById("mobile-nav");
  if (toggle && mobileNav) {
    toggle.addEventListener("click", function () {
      var open = mobileNav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  /* فلاتر صفحة مباريات اليوم */
  var filterBtns = document.querySelectorAll(".filter-btn");
  var blocks = document.querySelectorAll("[data-group]");
  if (filterBtns.length && blocks.length) {
    filterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var target = btn.getAttribute("data-filter");
        filterBtns.forEach(function (b) {
          b.classList.toggle("is-active", b === btn);
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        blocks.forEach(function (block) {
          var groups = (block.getAttribute("data-group") || "").split(" ");
          var show = target === "all" || groups.indexOf(target) !== -1;
          block.hidden = !show;
        });
      });
    });
  }

  /* ساعة التحديث في الشريط العلوي */
  var stamp = document.querySelector("[data-now]");
  if (stamp) {
    var d = new Date();
    stamp.textContent =
      d.toLocaleDateString("ar-EG", { weekday: "long", day: "numeric", month: "long" }) +
      " · " +
      d.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });
  }
})();
