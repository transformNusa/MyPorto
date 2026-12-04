import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export const initScrollEffects = () => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion) return;

  // 1. SCROLL PROGRESS BAR - Thin line at top showing scroll progress
  const progressBar = document.createElement("div");
  progressBar.className = "scroll-progress-bar";
  progressBar.setAttribute("aria-hidden", "true");
  document.body.appendChild(progressBar);

  gsap.to(progressBar, {
    scaleX: 1,
    ease: "none",
    scrollTrigger: {
      trigger: "body",
      start: "top top",
      end: "bottom bottom",
      scrub: 0.3,
    },
  });

  // 2. PARALLAX EFFECT - Photos move at different speeds
  const photoFrames = gsap.utils.toArray<HTMLElement>(".portrait-frame");
  photoFrames.forEach((frame) => {
    const image = frame.querySelector("img");
    if (!image) return;

    // Subtle parallax on the image inside frame
    gsap.to(image, {
      yPercent: 15,
      ease: "none",
      scrollTrigger: {
        trigger: frame,
        start: "top bottom",
        end: "bottom top",
        scrub: 1,
      },
    });
  });

  // 3. ROLL SECTIONS - Fade in with scale
  const rollSections = gsap.utils.toArray<HTMLElement>(".roll-section");
  rollSections.forEach((section) => {
    const heading = section.querySelector(".roll-section__heading");
    
    if (heading) {
      gsap.from(heading, {
        opacity: 0,
        y: 40,
        duration: 0.8,
        ease: "power2.out",
        scrollTrigger: {
          trigger: section,
          start: "top 75%",
          once: true,
        },
      });
    }
  });

  // 4. STORY SCREENS - Staggered reveal
  const storyScreens = gsap.utils.toArray<HTMLElement>(".photo-story-screen");
  storyScreens.forEach((screen, index) => {
    gsap.from(screen, {
      opacity: 0,
      y: 60,
      duration: 0.9,
      ease: "power3.out",
      scrollTrigger: {
        trigger: screen,
        start: "top 80%",
        once: true,
      },
    });
  });

  // 5. HERO SECTION - Parallax background tint
  const hero = document.querySelector<HTMLElement>(".photography-hero");
  if (hero) {
    gsap.to(hero, {
      yPercent: 20,
      ease: "none",
      scrollTrigger: {
        trigger: hero,
        start: "top top",
        end: "bottom top",
        scrub: 1.5,
      },
    });
  }

  // 6. RASA PICKER - Sticky with fade
  const rasaPicker = document.querySelector<HTMLElement>(".rasa-picker");
  if (rasaPicker) {
    ScrollTrigger.create({
      trigger: ".photography-page",
      start: "top -100px",
      end: "bottom bottom",
      onToggle: (self) => {
        gsap.to(rasaPicker, {
          opacity: self.isActive ? 0.9 : 1,
          duration: 0.3,
        });
      },
    });
  }

  // 7. AMBIENT COLOR TRANSITION - Smooth background color change per roll
  const rollList = document.querySelector<HTMLElement>("[data-roll-list]");
  if (rollList) {
    const rolls = Array.from(document.querySelectorAll<HTMLElement>("[data-roll]"));
    
    rolls.forEach((roll) => {
      const ambient = roll.dataset.ambient || "transparent";
      
      ScrollTrigger.create({
        trigger: roll,
        start: "top 50%",
        end: "bottom 50%",
        onEnter: () => {
          gsap.to(".photography-page", {
            "--selected-ambient": ambient,
            duration: 1.2,
            ease: "power2.inOut",
          });
        },
        onEnterBack: () => {
          gsap.to(".photography-page", {
            "--selected-ambient": ambient,
            duration: 1.2,
            ease: "power2.inOut",
          });
        },
      });
    });
  }

  // 8. FRAME COUNTER - Scale pulse on change
  const frameCounter = document.querySelector<HTMLElement>("[data-frame-counter]");
  if (frameCounter) {
    const observer = new MutationObserver(() => {
      gsap.fromTo(
        frameCounter,
        { scale: 1.15, opacity: 0.6 },
        { scale: 1, opacity: 1, duration: 0.4, ease: "back.out(2)" }
      );
    });
    observer.observe(frameCounter, { childList: true, characterData: true, subtree: true });
  }

  // 9. NEXT FRAME INVITATION - Slide up with glow
  const invitation = document.querySelector<HTMLElement>(".next-frame-invitation");
  if (invitation) {
    gsap.from(invitation, {
      opacity: 0,
      y: 80,
      duration: 1,
      ease: "power3.out",
      scrollTrigger: {
        trigger: invitation,
        start: "top 85%",
        once: true,
      },
    });
  }

  // 10. CURSOR TRAIL EFFECT - Enhanced camera cursor
  const cameraCursor = document.querySelector<HTMLElement>("[data-camera-cursor]");
  if (cameraCursor) {
    let mouseX = 0;
    let mouseY = 0;
    let cursorX = 0;
    let cursorY = 0;

    document.addEventListener("mousemove", (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    });

    // Smooth cursor follow with easing
    const updateCursor = () => {
      const dx = mouseX - cursorX;
      const dy = mouseY - cursorY;
      
      cursorX += dx * 0.15;
      cursorY += dy * 0.15;

      cameraCursor.style.transform = `translate(${cursorX}px, ${cursorY}px)`;
      
      requestAnimationFrame(updateCursor);
    };
    
    updateCursor();
  }

  // 11. CODE PAGE - Different animations for positive world
  const codePage = document.querySelector<HTMLElement>(".code-page");
  if (codePage) {
    const projectCards = gsap.utils.toArray<HTMLElement>(".project-card");
    
    projectCards.forEach((card, index) => {
      gsap.from(card, {
        opacity: 0,
        x: index % 2 === 0 ? -40 : 40,
        duration: 0.8,
        ease: "power2.out",
        scrollTrigger: {
          trigger: card,
          start: "top 80%",
          once: true,
        },
      });
    });
  }

  // 12. ABOUT PAGE - Staggered sections
  const aboutPage = document.querySelector<HTMLElement>(".about-page");
  if (aboutPage) {
    const sections = gsap.utils.toArray<HTMLElement>(".about-page section");
    
    sections.forEach((section) => {
      gsap.from(section.children, {
        opacity: 0,
        y: 30,
        duration: 0.8,
        stagger: 0.15,
        ease: "power2.out",
        scrollTrigger: {
          trigger: section,
          start: "top 75%",
          once: true,
        },
      });
    });
  }
};

// Auto-init when DOM is ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initScrollEffects);
} else {
  initScrollEffects();
}
