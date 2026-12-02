      // Privacy modal — open/close + focus trap + ARIA
      const privacyModal = document.getElementById("privacy-modal");
      if (privacyModal) {
        let lastFocus = null;
        const focusableSelector =
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

        const openPrivacy = (e) => {
          if (e) e.preventDefault();
          lastFocus = document.activeElement;
          privacyModal.classList.add("active");
          const first = privacyModal.querySelector(focusableSelector);
          if (first) first.focus();
        };
        const closePrivacy = () => {
          privacyModal.classList.remove("active");
          if (lastFocus && typeof lastFocus.focus === "function") {
            lastFocus.focus();
          }
        };

        document.querySelectorAll("[data-open-privacy]").forEach((el) => {
          el.addEventListener("click", openPrivacy);
        });

        privacyModal
          .querySelector(".modal-close")
          .addEventListener("click", closePrivacy);
        privacyModal.addEventListener("click", (e) => {
          if (e.target === privacyModal) closePrivacy();
        });

        // Focus trap + Escape
        privacyModal.addEventListener("keydown", (e) => {
          if (e.key === "Escape") {
            closePrivacy();
            return;
          }
          if (e.key !== "Tab") return;
          const focusable = privacyModal.querySelectorAll(focusableSelector);
          if (!focusable.length) return;
          const first = focusable[0];
          const last = focusable[focusable.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        });
      }

      // Trust grid — static, no JS needed

      // Optional phone; an email address is also sufficient to start a conversation.
      function contactValidationMessage(phone, email) {
        if (!phone && !email) return "Укажите телефон или электронную почту";
        if (phone) {
          const digits = phone.replace(/\D/g, "");
          if (!/^\+?[\d\s().-]+$/.test(phone) || digits.length < 10 || digits.length > 15) {
            return "Введите полный номер телефона или оставьте только электронную почту";
          }
        }
        return "";
      }

      // Feature accordion
      document.querySelectorAll(".feature-item").forEach((item) => {
        item.addEventListener("click", () => {
          const wasOpen = item.classList.contains("open");
          document
            .querySelectorAll(".feature-item.open")
            .forEach((el) => el.classList.remove("open"));
          if (!wasOpen) item.classList.add("open");
        });
      });

      // Navigation scroll + progress bar + sticky CTA
      const nav = document.getElementById("nav");
      const scrollProgress = document.getElementById("scroll-progress");
      const navCta = document.getElementById("nav-cta");
      const hero = document.getElementById("hero");
      // Cache layout-dependent values to avoid forced reflow on every scroll
      let docHeight = 0;
      let viewHeight = 0;
      let heroHeight = 0;
      let scrollTicking = false;

      const measureLayout = () => {
        docHeight = document.documentElement.scrollHeight;
        viewHeight = window.innerHeight;
        heroHeight = hero ? hero.offsetHeight : 0;
      };
      measureLayout();
      window.addEventListener("resize", measureLayout, { passive: true });
      window.addEventListener("load", measureLayout);

      window.addEventListener(
        "scroll",
        () => {
          if (scrollTicking) return;
          scrollTicking = true;
          requestAnimationFrame(() => {
            const y = window.scrollY;
            nav.classList.toggle("scrolled", y > 60);
            const max = docHeight - viewHeight;
            scrollProgress.style.width = max > 0 ? (y / max) * 100 + "%" : "0%";
            if (heroHeight && navCta) {
              navCta.classList.toggle("nav-cta-prominent", y > heroHeight);
            }
            scrollTicking = false;
          });
        },
        { passive: true },
      );

      // Burger menu
      const burger = document.querySelector(".burger");
      const navLinks = document.getElementById("nav-links");

      burger.addEventListener("click", () => {
        const isOpen = navLinks.classList.toggle("open");
        burger.classList.toggle("active", isOpen);
        burger.setAttribute("aria-expanded", isOpen);
        document.body.classList.toggle("body-menu-open", isOpen);
      });

      navLinks.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => {
          navLinks.classList.remove("open");
          burger.classList.remove("active");
          burger.setAttribute("aria-expanded", "false");
          document.body.classList.remove("body-menu-open");
        });
      });

      // Scroll reveal — robust version
      (function () {
        const els = document.querySelectorAll(".reveal");
        if (!("IntersectionObserver" in window)) {
          els.forEach((el) => el.classList.add("visible"));
          return;
        }

        const observer = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                entry.target.classList.add("visible");
                observer.unobserve(entry.target);
              }
            });
          },
          { threshold: 0.08, rootMargin: "0px 0px -20px 0px" },
        );

        els.forEach((el) => observer.observe(el));

        // Fallback: mark anything in viewport after 1.5s
        setTimeout(() => {
          els.forEach((el) => {
            if (!el.classList.contains("visible")) {
              const r = el.getBoundingClientRect();
              if (r.top < window.innerHeight + 100) {
                el.classList.add("visible");
              }
            }
          });
        }, 1500);
      })();

      // Захват UTM и yclid/gclid при первом заходе, хранение в sessionStorage.
      // Источник правды: первый переход с метками. Повторные заходы без меток
      // не перетирают зафиксированный источник.
      const UTM_STORAGE_KEY = "ultramol_attribution";
      const UTM_FIELDS = [
        "utm_source",
        "utm_medium",
        "utm_campaign",
        "utm_term",
        "utm_content",
        "yclid",
        "gclid",
      ];

      function captureAttribution() {
        const params = new URLSearchParams(location.search);
        const fromUrl = {};
        let hasAny = false;
        UTM_FIELDS.forEach((k) => {
          const v = params.get(k);
          if (v) {
            fromUrl[k] = v;
            hasAny = true;
          }
        });

        let stored = null;
        try {
          stored = JSON.parse(sessionStorage.getItem(UTM_STORAGE_KEY) || "null");
        } catch (_) {}

        if (hasAny && !stored) {
          fromUrl.first_referrer = document.referrer || "";
          fromUrl.first_landing = location.href;
          fromUrl.first_visit_at = new Date().toISOString();
          try {
            sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(fromUrl));
          } catch (_) {}
          return fromUrl;
        }
        return stored || fromUrl;
      }

      const attribution = captureAttribution();

      // Form handler — приём заявок на российском сервере (152-ФЗ, локализация ПД).
      // Эндпоинт lead.php размещён на ultramol.ru (РФ-хостинг). Данные больше НЕ уходят в Google.
      const FORM_ENDPOINT = "https://api.ultramol.ru/lead.php";

      const contactForm = document.getElementById("contact-form");
      if (contactForm) {
        const submitBtn = contactForm.querySelector(".form-submit");
        const originalBtnText = submitBtn ? submitBtn.textContent : "";
        const phoneInput = contactForm.querySelector("#phone");
        const emailInput = contactForm.querySelector("#email");

        // Clear custom errors while editing so native validation cannot trap the user.
        [phoneInput, emailInput].forEach((input) => {
          input.addEventListener("input", () => phoneInput.setCustomValidity(""));
        });

        const setError = (msg) => {
          let err = contactForm.querySelector(".form-error");
          if (!err) {
            err = document.createElement("div");
            err.className = "form-error";
            err.setAttribute("role", "alert");
            contactForm.insertBefore(err, submitBtn);
          }
          err.textContent = msg;
        };

        const clearError = () => {
          const err = contactForm.querySelector(".form-error");
          if (err) err.remove();
        };

        const resetSubmitBtn = () => {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = originalBtnText;
          }
        };

        const showSuccess = () => {
          resetSubmitBtn();
          const card = contactForm.closest(".form-card");
          contactForm.style.display = "none";

          const success = document.createElement("div");
          success.className = "form-success";

          const icon = document.createElement("div");
          icon.className = "form-success-icon";
          icon.textContent = "✓";

          const heading = document.createElement("h3");
          heading.textContent = "Заявка отправлена";

          const body = document.createElement("p");
          body.textContent = "Мы свяжемся с вами в течение рабочего дня.";

          const resetBtn = document.createElement("button");
          resetBtn.type = "button";
          resetBtn.className = "form-reset-btn";
          resetBtn.textContent = "Отправить ещё одну";
          resetBtn.addEventListener("click", () => {
            success.remove();
            contactForm.style.display = "block";
            contactForm.reset();
            phoneInput.setCustomValidity("");
            resetSubmitBtn();
          });

          success.append(icon, heading, body, resetBtn);
          card.appendChild(success);
        };

        contactForm.addEventListener("submit", async (e) => {
          e.preventDefault();
          clearError();

          phoneInput.setCustomValidity(contactValidationMessage(
            phoneInput.value.trim(), emailInput.value.trim(),
          ));
          if (!contactForm.reportValidity()) return;

          const payload = {
            consent: contactForm.querySelector("#consent").checked,
            consentVersion: "2026-12-02",
            name: contactForm.name.value.trim(),
            company: contactForm.company.value.trim(),
            phone: contactForm.phone.value.trim(),
            email: contactForm.email.value.trim(),
            material: contactForm.material.value.trim(),
            page: location.href,
            referrer: document.referrer || "",
            userAgent: navigator.userAgent,
            utm_source: attribution.utm_source || "",
            utm_medium: attribution.utm_medium || "",
            utm_campaign: attribution.utm_campaign || "",
            utm_term: attribution.utm_term || "",
            utm_content: attribution.utm_content || "",
            yclid: attribution.yclid || "",
            gclid: attribution.gclid || "",
            first_referrer: attribution.first_referrer || "",
            first_landing: attribution.first_landing || "",
            first_visit_at: attribution.first_visit_at || "",
          };

          if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.textContent = "Отправка…";
          }

          try {
            // Show success only after the server confirms acceptance.
            const response = await fetch(FORM_ENDPOINT, {
              method: "POST",
              mode: "cors",
              credentials: "omit",
              headers: { "Content-Type": "text/plain;charset=utf-8" },
              body: JSON.stringify(payload),
              keepalive: true,
            });
            if (!response.ok) throw new Error("Lead endpoint rejected the request");
            const result = await response.json();
            if (result.ok !== true) throw new Error("Lead was not accepted");
            if (typeof window.__umTrackGoal === "function") {
              window.__umTrackGoal("form_submit");
            }
            showSuccess();
          } catch (err) {
            setError(
              "Не удалось отправить. Проверьте соединение или позвоните нам — контакты в шапке."
            );
            resetSubmitBtn();
          }
        });
      }

      // Phone & email click tracking (Метрика цели)
      document.addEventListener("click", (e) => {
        const a = e.target.closest && e.target.closest("a[href]");
        if (!a) return;
        const href = a.getAttribute("href") || "";
        if (typeof window.__umTrackGoal !== "function") return;
        if (href.startsWith("tel:")) {
          window.__umTrackGoal("phone_click");
        } else if (href.startsWith("mailto:")) {
          window.__umTrackGoal("email_click");
        }
      });

      // Smooth scroll
      document.querySelectorAll('a[href^="#"]:not(.skip-link)').forEach((a) => {
        a.addEventListener("click", (e) => {
          const href = a.getAttribute("href");
          if (href === "#" || href.length < 2) return;
          e.preventDefault();
          const t = document.querySelector(href);
          if (t) t.scrollIntoView({
            behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? "instant" : "smooth",
            block: "start",
          });
        });
      });

      // ═══════════════════════════════════════
      // Аналитика загружается после отдельного выбора посетителя.
      (function () {
        const STORAGE_KEY = "ultramol_analytics_consent";
        const banner = document.getElementById("cookie-banner");
        const YM_COUNTER_ID = 108687631;

        if (!banner) return;

        let choice;
        try {
          choice = localStorage.getItem(STORAGE_KEY);
        } catch (_) {}

        function initMetrica() {
          if (window.ym) return;
          (function (m, e, t, r, i, k, a) {
            m[i] =
              m[i] ||
              function () {
                (m[i].a = m[i].a || []).push(arguments);
              };
            m[i].l = 1 * new Date();
            for (var j = 0; j < document.scripts.length; j++) {
              if (document.scripts[j].src === r) return;
            }
            (k = e.createElement(t)),
              (a = e.getElementsByTagName(t)[0]),
              (k.async = 1),
              (k.src = r),
              a.parentNode.insertBefore(k, a);
          })(
            window,
            document,
            "script",
            "https://mc.yandex.ru/metrika/tag.js",
            "ym",
          );
          window.ym(YM_COUNTER_ID, "init", {
            clickmap: true,
            trackLinks: true,
            accurateTrackBounce: true,
            webvisor: true,
            ecommerce: "dataLayer",
          });
        }

        window.__umTrackGoal = function (name, params) {
          if (choice === "accepted" && window.ym) {
            window.ym(YM_COUNTER_ID, "reachGoal", name, params);
          }
        };

        if (choice === "accepted") initMetrica();
        banner.hidden = choice === "accepted" || choice === "declined";

        function recordChoice(nextChoice) {
          const previouslyAccepted = choice === "accepted";
          choice = nextChoice;
          try {
            localStorage.setItem(STORAGE_KEY, nextChoice);
          } catch (_) {}
          banner.hidden = true;

          if (nextChoice === "accepted") {
            initMetrica();
          } else if (previouslyAccepted) {
            // Счётчик уже загружен. Снимаем его и обновляем страницу.
            if (window.ym) window.ym(YM_COUNTER_ID, "destruct");
            location.reload();
          }
        }

        // A withdrawal applies to every open tab on this host.
        window.addEventListener("storage", (event) => {
          if (event.key !== STORAGE_KEY && event.key !== null) return;
          const nextChoice = event.newValue;
          if (nextChoice === choice) return;
          if (choice === "accepted") {
            choice = nextChoice;
            if (window.ym) window.ym(YM_COUNTER_ID, "destruct");
            location.reload();
          } else {
            choice = nextChoice;
            if (choice === "accepted") initMetrica();
            banner.hidden = choice === "accepted" || choice === "declined";
          }
        });

        document.getElementById("cookie-accept").addEventListener("click", () => {
          recordChoice("accepted");
        });
        document.getElementById("cookie-decline").addEventListener("click", () => {
          recordChoice("declined");
        });
        const settings = document.getElementById("cookie-settings");
        settings.hidden = false;
        settings.addEventListener("click", () => {
          banner.hidden = false;
          document.getElementById("cookie-decline").focus();
        });
      })();
