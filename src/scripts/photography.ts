import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

interface ExifSummary {
  camera?: string | null;
  lens?: string | null;
  focalLength?: string | null;
  aperture?: string | null;
  shutter?: string | null;
  iso?: string | null;
  date?: string | null;
}

gsap.registerPlugin(ScrollTrigger);

const setupPhotography = () => {
  ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
  const page = document.querySelector<HTMLElement>(".photography-page");
  if (!page) return;

  const frames = Array.from(page.querySelectorAll<HTMLElement>("figure[data-frame][data-position]"));
  const openers = Array.from(page.querySelectorAll<HTMLButtonElement>("[data-gallery-photo]"));
  const counter = page.querySelector<HTMLOutputElement>("[data-frame-counter]");
  const dialog = document.querySelector<HTMLDialogElement>(".lightbox");
  const lightboxImage = dialog?.querySelector<HTMLImageElement>("[data-lightbox-image]");
  const lightboxCount = dialog?.querySelector<HTMLElement>("[data-lightbox-count]");
  const lightboxRoll = dialog?.querySelector<HTMLElement>("[data-lightbox-roll]");
  const lightboxTitle = dialog?.querySelector<HTMLElement>("#lightbox-title");
  const lightboxStory = dialog?.querySelector<HTMLElement>("[data-lightbox-story]");
  const lightboxSubject = dialog?.querySelector<HTMLElement>("[data-lightbox-subject]");
  const lightboxExif = dialog?.querySelector<HTMLElement>("[data-lightbox-exif]");
  const cursor = document.querySelector<HTMLElement>("[data-camera-cursor]");
  const cursorLabel = cursor?.querySelector<HTMLElement>(".camera-cursor__label");
  const intro = document.querySelector<HTMLElement>("[data-film-intro]");
  const lightboxLighting = dialog?.querySelector<HTMLElement>("[data-lightbox-lighting]");
  const lightboxGrid = dialog?.querySelector<HTMLButtonElement>("[data-lightbox-grid]");

  if (!frames.length) return;
  if (
    !counter || !dialog || !lightboxImage || !lightboxCount || !lightboxRoll
    || !lightboxTitle || !lightboxStory || !lightboxSubject || !lightboxExif
    || !cursor || !cursorLabel || !intro || !lightboxLighting
  ) {
    throw new Error("Photography interactions are missing required page elements.");
  }

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const shouldPlayIntro = !reducedMotion && sessionStorage.getItem("darkroom-intro-seen") !== "true";
  const uniquePhotos = [...new Map(
    openers.map((opener) => [`${opener.dataset.photoRoll}/${opener.dataset.photoFrame}`, opener]),
  ).values()];
  let returnFocusTo: HTMLButtonElement | null = null;
  let focusLockTimer = 0;

  if (!reducedMotion) {
    for (const frame of frames) {
      const image = frame.querySelector<HTMLImageElement>("img");
      if (!image) throw new Error(`Missing portrait image for frame ${frame.dataset.frame}.`);
      const focusX = Number(frame.dataset.focusX) * 100;
      const focusY = Number(frame.dataset.focusY) * 100;

      gsap.fromTo(
        image,
        {
          filter: "brightness(0.38) contrast(0.82) blur(6px)",
          clipPath: `circle(8% at ${focusX}% ${focusY}%)`,
        },
        {
          filter: "brightness(1) contrast(1) blur(0px)",
          clipPath: `circle(150% at ${focusX}% ${focusY}%)`,
          duration: 1.25,
          delay: shouldPlayIntro ? 0.84 : 0,
          ease: "power2.out",
          immediateRender: false,
          scrollTrigger: {
            trigger: frame,
            start: "top 82%",
            once: true,
          },
          onComplete: () => {
            image.style.filter = "none";
          },
        },
      );
    }
  } else {
    frames.forEach((frame) => frame.classList.add("portrait-frame--developed"));
  }

  if ("IntersectionObserver" in window) {
    const counterObserver = new IntersectionObserver(
      (entries) => {
        const active = entries
          .filter((entry) => entry.isIntersecting)
          .sort((first, second) => first.boundingClientRect.top - second.boundingClientRect.top)[0]
          ?.target as HTMLElement | undefined;
        if (!active) return;
        counter.value = `FRAME ${String(active.dataset.position).padStart(2, "0")} / ${String(active.dataset.total).padStart(2, "0")}`;
      },
      { rootMargin: "-42% 0px -42% 0px", threshold: 0 },
    );
    frames.forEach((frame) => counterObserver.observe(frame));
  }

  const exifFor = (opener: HTMLButtonElement): ExifSummary => {
    const rawExif = opener.dataset.photoExif;
    return rawExif ? JSON.parse(rawExif) as ExifSummary : {};
  };

  const exifCaption = (exif: ExifSummary) => {
    const details = [
      exif.camera,
      exif.lens,
      exif.focalLength,
      exif.aperture,
      exif.shutter,
      exif.iso,
      exif.date,
    ].filter((value): value is string => Boolean(value));
    return details.length ? details.join(" · ") : "EXIF BELUM TERSEDIA";
  };

  const preload = (index: number) => {
    const opener = uniquePhotos[(index + uniquePhotos.length) % uniquePhotos.length];
    if (!opener?.dataset.photoSrc) return;
    const image = new Image();
    image.src = opener.dataset.photoSrc;
  };

  const shutter = new Audio("/audio/shutter.wav");
  shutter.preload = "auto";
  const shutterButton = page.querySelector<HTMLButtonElement>("[data-shutter-toggle]");
  let shutterEnabled = localStorage.getItem("darkroom-shutter") === "on";

  const renderShutterState = () => {
    if (!shutterButton) return;
    shutterButton.textContent = shutterEnabled ? "SHUTTER ON" : "SHUTTER OFF";
    shutterButton.setAttribute("aria-pressed", String(shutterEnabled));
  };

  renderShutterState();
  shutterButton?.addEventListener("click", () => {
    shutterEnabled = !shutterEnabled;
    localStorage.setItem("darkroom-shutter", shutterEnabled ? "on" : "off");
    renderShutterState();
  });

  const playShutter = () => {
    if (!shutterEnabled) return;
    shutter.currentTime = 0;
    void shutter.play().catch(() => {
      if (shutterButton) shutterButton.textContent = "SOUND UNAVAILABLE";
    });
  };

  const settingsToggle = page.querySelector<HTMLButtonElement>("[data-settings-toggle]");
  const settingsPanel = page.querySelector<HTMLElement>("[data-settings-panel]");
  settingsToggle?.addEventListener("click", () => {
    if (!settingsPanel) return;
    const open = settingsToggle.getAttribute("aria-expanded") === "true";
    settingsToggle.setAttribute("aria-expanded", String(!open));
    settingsPanel.hidden = open;
  });
  document.addEventListener("click", (event) => {
    if (!settingsPanel || !settingsToggle || settingsPanel.hidden) return;
    if (!settingsPanel.contains(event.target as Node) && !settingsToggle.contains(event.target as Node)) {
      settingsPanel.hidden = true;
      settingsToggle.setAttribute("aria-expanded", "false");
    }
  });

  const showPhoto = (index: number, playSound = false) => {
    const opener = uniquePhotos[(index + uniquePhotos.length) % uniquePhotos.length];
    if (!opener) throw new Error(`Missing portrait at sequence position ${index + 1}.`);

    lightboxImage.src = opener.dataset.photoSrc ?? "";
    lightboxImage.alt = opener.dataset.photoAlt ?? "";
    lightboxCount.textContent = `FRAME ${String(opener.dataset.photoPosition).padStart(2, "0")} / ${String(opener.dataset.photoTotal).padStart(2, "0")}`;
    lightboxRoll.textContent = `${opener.dataset.photoRoll ?? ""} · ${opener.dataset.photoFrame ?? ""}`;
    lightboxTitle.textContent = opener.dataset.photoRoll ?? "";
    lightboxStory.textContent = opener.dataset.photoStory ?? "";
    lightboxSubject.hidden = !opener.dataset.photoSubject;
    lightboxSubject.textContent = opener.dataset.photoSubject
      ? `${opener.dataset.photoSubject} · DENGAN IZIN`
      : "";
    lightboxExif.textContent = exifCaption(exifFor(opener));
    const lighting = opener.dataset.photoLighting;
    lightboxLighting.hidden = !lighting;
    lightboxLighting.textContent = lighting ? `LIGHTING · ${lighting}` : "";

    const activeIndex = uniquePhotos.indexOf(opener);
    preload(activeIndex - 1);
    preload(activeIndex + 1);
    if (playSound) playShutter();
  };

  openers.forEach((opener) => {
    opener.addEventListener("click", () => {
      const index = Number(opener.dataset.photoPosition) - 1;
      showPhoto(index);
      returnFocusTo = opener;
      dialog.showModal();
      dialog.querySelector<HTMLButtonElement>("[data-lightbox-close]")?.focus();
    });
  });

  dialog.addEventListener("close", () => {
    returnFocusTo?.focus();
    returnFocusTo = null;
  });
  dialog.querySelector("[data-lightbox-close]")?.addEventListener("click", () => dialog.close());
  lightboxGrid?.addEventListener("click", () => {
    const enabled = lightboxGrid.getAttribute("aria-pressed") !== "true";
    lightboxGrid.setAttribute("aria-pressed", String(enabled));
    lightboxGrid.textContent = enabled ? "GRID ON" : "GRID OFF";
    dialog.classList.toggle("has-rule-grid", enabled);
  });
  dialog.querySelector("[data-lightbox-previous]")?.addEventListener("click", () => {
    const active = uniquePhotos.findIndex((opener) => opener.dataset.photoFrame === lightboxRoll.textContent?.split(" · ").at(-1));
    showPhoto(active - 1, true);
  });
  dialog.querySelector("[data-lightbox-next]")?.addEventListener("click", () => {
    const active = uniquePhotos.findIndex((opener) => opener.dataset.photoFrame === lightboxRoll.textContent?.split(" · ").at(-1));
    showPhoto(active + 1, true);
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      dialog.close();
      return;
    }
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const frame = lightboxRoll.textContent?.split(" · ").at(-1);
    const active = uniquePhotos.findIndex((opener) => opener.dataset.photoFrame === frame);
    showPhoto(active + (event.key === "ArrowRight" ? 1 : -1), true);
  });

  const lightboxStage = dialog.querySelector<HTMLElement>("[data-lightbox-stage]");
  let swipeStartX: number | null = null;
  lightboxStage?.addEventListener("pointerdown", (event) => {
    swipeStartX = event.pointerType === "touch" ? event.clientX : null;
  });
  lightboxStage?.addEventListener("pointerup", (event) => {
    if (swipeStartX === null) return;
    const distance = event.clientX - swipeStartX;
    swipeStartX = null;
    if (Math.abs(distance) < 48) return;
    const frame = lightboxRoll.textContent?.split(" · ").at(-1);
    const active = uniquePhotos.findIndex((opener) => opener.dataset.photoFrame === frame);
    showPhoto(active + (distance < 0 ? 1 : -1), true);
  });

  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  if (finePointer.matches && !reducedMotion) {
    openers.forEach((opener) => {
      opener.addEventListener("pointerenter", () => {
        opener.classList.add("is-mouse-active");
        cursor.classList.add("is-visible");
        cursor.classList.remove("is-locked", "is-locking");
        const exif = exifFor(opener);
        cursorLabel.textContent = `${exif.aperture ?? "AF"} · ${exif.iso ?? opener.dataset.photoFrame ?? ""}`;
      });
      opener.addEventListener("pointermove", (event) => {
        if (event.pointerType !== "mouse") return;
        const bounds = opener.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width;
        const y = (event.clientY - bounds.top) / bounds.height;
        const tiltX = ((x - 0.5) * 12).toFixed(2);
        const tiltY = ((0.5 - y) * 12).toFixed(2);
        opener.style.setProperty("--photo-tilt-x", `${tiltX}deg`);
        opener.style.setProperty("--photo-tilt-y", `${tiltY}deg`);
        opener.style.setProperty("--photo-lift", "-10px");
        opener.style.setProperty("--photo-glare-x", `${(x * 100).toFixed(1)}%`);
        opener.style.setProperty("--photo-glare-y", `${(y * 100).toFixed(1)}%`);
        opener.style.setProperty("--photo-shift-x", `${((0.5 - x) * 8).toFixed(1)}px`);
        opener.style.setProperty("--photo-shift-y", `${((0.5 - y) * 8).toFixed(1)}px`);
        cursor.style.left = `${event.clientX}px`;
        cursor.style.top = `${event.clientY}px`;
        window.clearTimeout(focusLockTimer);
        cursor.classList.remove("is-locked", "is-locking");
        focusLockTimer = window.setTimeout(() => {
          const bounds = opener.getBoundingClientRect();
          const focusX = Number(opener.dataset.focusX);
          const focusY = Number(opener.dataset.focusY);
          cursor.style.left = `${bounds.left + bounds.width * focusX}px`;
          cursor.style.top = `${bounds.top + bounds.height * focusY}px`;
          cursor.classList.add("is-locked", "is-locking");
          window.setTimeout(() => cursor.classList.remove("is-locking"), 400);
        }, 180);
      });
      opener.addEventListener("pointerleave", () => {
        window.clearTimeout(focusLockTimer);
        opener.classList.remove("is-mouse-active");
        ["--photo-tilt-x", "--photo-tilt-y", "--photo-lift", "--photo-glare-x", "--photo-glare-y", "--photo-shift-x", "--photo-shift-y"]
          .forEach((property) => opener.style.removeProperty(property));
        cursor.classList.remove("is-visible", "is-locked", "is-locking");
      });
    });
  }

  const tintButton = page.querySelector<HTMLButtonElement>("[data-tint-toggle]");
  const hour = new Date().getHours();
  const ambientTint = hour >= 16 && hour < 20
    ? "rgb(255 59 31 / 4%)"
    : hour >= 20 || hour < 6
      ? "rgb(116 135 145 / 4%)"
      : "transparent";
  let tintEnabled = localStorage.getItem("darkroom-tint") !== "off";

  const renderTintState = () => {
    page.style.setProperty("--time-tint", tintEnabled ? ambientTint : "transparent");
    tintButton?.setAttribute("aria-pressed", String(tintEnabled));
    if (tintButton) tintButton.textContent = tintEnabled ? "TINT ON" : "TINT OFF";
  };

  renderTintState();
  tintButton?.addEventListener("click", () => {
    tintEnabled = !tintEnabled;
    localStorage.setItem("darkroom-tint", tintEnabled ? "on" : "off");
    renderTintState();
  });

  const rollList = page.querySelector<HTMLElement>("[data-roll-list]");
  const rasaLinks = Array.from(page.querySelectorAll<HTMLAnchorElement>("[data-rasa-link]"));
  rasaLinks.forEach((link) => {
    link.addEventListener("click", () => {
      const slug = link.dataset.rasaLink;
      const target = slug ? rollList?.querySelector<HTMLElement>(`[data-roll="${slug}"]`) : null;
      if (!target || !rollList) return;
      page.style.setProperty("--selected-ambient", target.dataset.ambient ?? "transparent");
      rasaLinks.forEach((item) => item.setAttribute("aria-current", String(item === link)));
      requestAnimationFrame(() => ScrollTrigger.refresh());
    });
  });

  const validFrames = new Set(openers.map((opener) => opener.dataset.photoFrame ?? "").filter(Boolean));
  const readFavorites = () => {
    const url = new URL(window.location.href);
    const urlFrames = (url.searchParams.get("fav") ?? "")
      .split(",")
      .map((frame) => frame.trim())
      .filter((frame) => validFrames.has(frame));
    const storedFrames = (localStorage.getItem("darkroom-favorites") ?? "")
      .split(",")
      .map((frame) => frame.trim())
      .filter((frame) => validFrames.has(frame));
    const urlHasFavorites = url.searchParams.has("fav");
    return urlHasFavorites ? [...new Set(urlFrames)] : [...new Set(storedFrames)];
  };

  let favorites = readFavorites();
  const favoritesBanner = page.querySelector<HTMLElement>("[data-favorites-banner]");
  const favoritesTray = page.querySelector<HTMLElement>("[data-favorites-tray]");
  const favoritesCount = page.querySelector<HTMLElement>("[data-favorites-count]");
  const clearFavorites = page.querySelector<HTMLAnchorElement>("[data-clear-favorites]");
  const sendFavorites = page.querySelector<HTMLButtonElement>("[data-send-favorites]");
  const shareFavorites = page.querySelector<HTMLButtonElement>("[data-share-favorites]");
  const sessionLink = page.querySelector<HTMLAnchorElement>("[data-session-link]");

  const favoritesHref = (phone: string, text: string) => {
    const base = phone ? `https://wa.me/${phone}` : "https://wa.me/";
    return `${base}?text=${encodeURIComponent(text)}`;
  };

  const renderFavorites = () => {
    const sorted = [...favorites].sort();
    openers.forEach((opener) => {
      const frame = opener.dataset.photoFrame ?? "";
      const button = opener.parentElement?.querySelector<HTMLButtonElement>(`[data-favorite-toggle][data-frame="${frame}"]`);
      if (!button) return;
      const selected = favorites.includes(frame);
      button.setAttribute("aria-pressed", String(selected));
      button.setAttribute("aria-label", selected
        ? `Hapus frame ${frame} dari favorit`
        : `Tambah frame ${frame} ke favorit`);
    });

    const url = new URL(window.location.href);
    if (sorted.length) url.searchParams.set("fav", sorted.join(","));
    else url.searchParams.delete("fav");
    window.history.replaceState({}, "", url);
    localStorage.setItem("darkroom-favorites", sorted.join(","));

    if (favoritesCount) favoritesCount.textContent = `${sorted.length} favorit`;
    if (favoritesTray) favoritesTray.hidden = sorted.length === 0;
    if (favoritesBanner) favoritesBanner.hidden = !new URL(window.location.href).searchParams.has("fav");
    const absoluteUrl = window.location.href;
    if (sendFavorites) {
      sendFavorites.onclick = () => {
        const phone = page.dataset.whatsapp ?? "";
        const text = `Halo Alip, aku suka frame ${sorted.join(", ")} dari webmu. Ini pilihanku: ${absoluteUrl}`;
        window.open(favoritesHref(phone, text), "_blank", "noopener,noreferrer");
      };
    }
    if (shareFavorites) {
      shareFavorites.onclick = async () => {
        const text = `Halo Alip, aku suka frame ${sorted.join(", ")} dari webmu. Ini pilihanku: ${absoluteUrl}`;
        if (navigator.share) {
          await navigator.share({ text }).catch(() => undefined);
        } else {
          window.open(favoritesHref("", text), "_blank", "noopener,noreferrer");
        }
      };
    }
    if (sessionLink) {
      const phone = page.dataset.whatsapp ?? "";
      const suffix = sorted.length ? ` Frame favoritku: ${sorted.join(", ")}.` : "";
      const text = `Halo Alip, aku tertarik untuk memesan sesi foto.${suffix}`;
      sessionLink.href = favoritesHref(phone, text);
      sessionLink.target = "_blank";
      sessionLink.rel = "noopener noreferrer";
    }
  };

  page.querySelectorAll<HTMLButtonElement>("[data-favorite-toggle]").forEach((button) => {
    button.addEventListener("click", () => {
      const frame = button.dataset.frame ?? "";
      favorites = favorites.includes(frame)
        ? favorites.filter((item) => item !== frame)
        : [...favorites, frame];
      renderFavorites();

      if (!reducedMotion) {
        page.querySelectorAll<HTMLElement>("[data-lamp-control]").forEach((lamp) => {
          const frame = lamp.closest<HTMLElement>("[data-frame]");
          if (!frame) return;
          const image = frame.querySelector<HTMLElement>(".portrait-frame__image");
          const reset = lamp.querySelector<HTMLButtonElement>("[data-lamp-reset]");
          let lampX = 50;
          let lampY = 50;
          const applyLamp = () => {
            frame.style.setProperty("--lamp-x", `${lampX}%`);
            frame.style.setProperty("--lamp-y", `${lampY}%`);
            lamp.setAttribute("aria-valuenow", String(Math.round(lampX)));
            lamp.style.setProperty("--lamp-x", `${lampX}%`);
            lamp.style.setProperty("--lamp-y", `${lampY}%`);
            image?.classList.add("is-lit");
          };
          const resetLamp = () => {
            lampX = 50;
            lampY = 50;
            frame.style.removeProperty("--lamp-x");
            frame.style.removeProperty("--lamp-y");
            lamp.style.removeProperty("--lamp-x");
            lamp.style.removeProperty("--lamp-y");
            lamp.setAttribute("aria-valuenow", "50");
            image?.classList.remove("is-lit");
          };
          lamp.addEventListener("pointerdown", (event) => {
            lamp.setPointerCapture(event.pointerId);
            const move = (pointerEvent: PointerEvent) => {
              const bounds = frame.getBoundingClientRect();
              lampX = Math.max(0, Math.min(100, ((pointerEvent.clientX - bounds.left) / bounds.width) * 100));
              lampY = Math.max(0, Math.min(100, ((pointerEvent.clientY - bounds.top) / bounds.height) * 100));
              applyLamp();
            };
            move(event);
            lamp.addEventListener("pointermove", move);
            lamp.addEventListener("pointerup", () => lamp.removeEventListener("pointermove", move), { once: true });
          });
          lamp.addEventListener("keydown", (event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              resetLamp();
              return;
            }
            const step = event.shiftKey ? 10 : 2;
            if (event.key === "ArrowLeft") lampX -= step;
            else if (event.key === "ArrowRight") lampX += step;
            else if (event.key === "ArrowUp") lampY -= step;
            else if (event.key === "ArrowDown") lampY += step;
            else return;
            event.preventDefault();
            lampX = Math.max(0, Math.min(100, lampX));
            lampY = Math.max(0, Math.min(100, lampY));
            applyLamp();
          });
          reset?.addEventListener("click", resetLamp);
        });
      }
    });
  });
  clearFavorites?.addEventListener("click", (event) => {
    event.preventDefault();
    favorites = [];
    renderFavorites();
  });
  renderFavorites();

  document.querySelectorAll<HTMLElement>(".film-strip-scroll").forEach((track) => {
    track.addEventListener("wheel", (event) => {
      if (
        !finePointer.matches
        || track.scrollWidth <= track.clientWidth
        || event.shiftKey
        || Math.abs(event.deltaY) <= Math.abs(event.deltaX)
      ) return;
      track.scrollLeft += event.deltaY;
      event.preventDefault();
    }, { passive: false });
  });

  if (!shouldPlayIntro) return;

  const count = intro.querySelector<HTMLElement>("[data-film-count]");
  const skipButton = intro.querySelector<HTMLButtonElement>("[data-intro-skip]");
  if (!count || !skipButton) throw new Error("Film intro is missing its counter or skip button.");

  let countdown = 3;
  let introTimer = 0;
  let finished = false;
  intro.hidden = false;
  intro.setAttribute("aria-hidden", "false");
  document.body.classList.add("is-intro-active");

  const finishIntro = () => {
    if (finished) return;
    finished = true;
    window.clearInterval(introTimer);
    sessionStorage.setItem("darkroom-intro-seen", "true");
    intro.classList.add("is-leaving");
    intro.setAttribute("aria-hidden", "true");
    document.removeEventListener("keydown", finishIntro);
    window.setTimeout(() => {
      intro.hidden = true;
      intro.classList.remove("is-leaving");
      document.body.classList.remove("is-intro-active");
    }, 180);
  };

  intro.addEventListener("click", finishIntro, { once: true });
  document.addEventListener("keydown", finishIntro, { once: true });
  skipButton.addEventListener("click", finishIntro);
  introTimer = window.setInterval(() => {
    countdown -= 1;
    if (countdown === 0) {
      finishIntro();
      return;
    }
    count.textContent = String(countdown);
    count.style.animation = "none";
    requestAnimationFrame(() => {
      count.style.animation = "";
    });
  }, 280);
};

document.addEventListener("astro:page-load", setupPhotography);
