(function initializeThemeToggle() {
  const toggle = document.querySelector(".theme-toggle");
  if (!toggle) return;

  const root = document.documentElement;
  const themeColor = document.querySelector('meta[name="theme-color"]');

  function applyTheme(theme, persist) {
    root.dataset.theme = theme;
    toggle.setAttribute(
      "aria-label",
      `Switch to ${theme === "light" ? "dark" : "light"} mode`
    );
    toggle.setAttribute("aria-pressed", String(theme === "light"));

    if (themeColor) {
      themeColor.content = theme === "light" ? "#ffffff" : "#111415";
    }

    if (persist) {
      try {
        localStorage.setItem("portfolio-theme", theme);
      } catch (error) {
        console.error("Unable to save the selected portfolio theme.", error);
      }
    }
  }

  applyTheme(root.dataset.theme === "light" ? "light" : "dark", false);
  toggle.addEventListener("click", function () {
    applyTheme(root.dataset.theme === "light" ? "dark" : "light", true);
  });
})();

const year = document.querySelector("#year");

if (year) {
  year.textContent = String(new Date().getFullYear());
}

const navigationLinks = Array.from(document.querySelectorAll(".site-nav a"));
const navigationTargets = navigationLinks.map(function (link) {
  return document.querySelector(link.getAttribute("href"));
}).filter(Boolean);

function setCurrentSection(sectionId) {
  navigationLinks.forEach(function (link) {
    if (link.hash === `#${sectionId}`) {
      link.setAttribute("aria-current", "location");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

if ("IntersectionObserver" in window && navigationTargets.length) {
  const sectionObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) setCurrentSection(entry.target.id);
    });
  }, {
    rootMargin: "-38% 0px -52% 0px",
    threshold: 0
  });

  navigationTargets.forEach(function (target) {
    sectionObserver.observe(target);
  });
} else if (navigationTargets.length) {
  setCurrentSection(navigationTargets[0].id);
}

const cursorRing = document.querySelector(".custom-cursor-ring");
const cursorDot = document.querySelector(".custom-cursor-dot");
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

if (cursorRing && cursorDot && finePointer.matches && !reducedMotion.matches) {
  document.body.classList.add("has-custom-cursor");
  let pointerX = 0;
  let pointerY = 0;
  let framePending = false;

  document.addEventListener("pointermove", function (event) {
    pointerX = event.clientX;
    pointerY = event.clientY;
    cursorRing.classList.add("is-visible");
    cursorDot.classList.add("is-visible");

    if (framePending) return;
    framePending = true;
    window.requestAnimationFrame(function () {
      const position = `translate3d(${pointerX}px, ${pointerY}px, 0) translate(-50%, -50%)`;
      cursorRing.style.transform = position;
      cursorDot.style.transform = position;
      framePending = false;
    });
  });

  document.addEventListener("pointerover", function (event) {
    const target = event.target;
    if (!(target instanceof Element)) return;
    cursorRing.classList.toggle("is-hovered", Boolean(target.closest("a, button")));
  });

  document.addEventListener("pointerleave", function () {
    cursorRing.classList.remove("is-visible", "is-hovered");
    cursorDot.classList.remove("is-visible");
  });
}

(function initializeContributionHeatmap() {
  const state = document.querySelector("#contribution-state");
  const heatmap = document.querySelector("#contribution-heatmap");
  const yearLabel = document.querySelector("#contribution-year");
  const scrollRegion = document.querySelector("#contribution-scroll");
  const chart = document.querySelector("#contribution-chart");
  const monthLabels = document.querySelector("#contribution-months");
  const grid = document.querySelector("#contribution-grid");
  const statisticsContainer = document.querySelector("#contribution-statistics");
  const statistics = {
    totalContributions: {
      item: document.querySelector("#stat-total-contributions"),
      value: document.querySelector("#value-total-contributions")
    },
    activeDays: {
      item: document.querySelector("#stat-active-days"),
      value: document.querySelector("#value-active-days")
    },
    bestStreak: {
      item: document.querySelector("#stat-best-streak"),
      value: document.querySelector("#value-best-streak")
    },
    contests: {
      item: document.querySelector("#stat-contests"),
      value: document.querySelector("#value-contests")
    }
  };

  if (!state || !heatmap || !yearLabel || !scrollRegion || !chart || !monthLabels || !grid) {
    return;
  }

  const year = new Date().getFullYear();

  function fetchTufJSON(url) {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(function () {
      controller.abort();
    }, 12000);

    return fetch(url, {
      headers: { Accept: "application/json" },
      signal: controller.signal
    })
      .then(function (response) {
        if (!response.ok) {
          throw new Error(`TUF Stats API returned HTTP ${response.status}`);
        }
        return response.json();
      })
      .finally(function () {
        window.clearTimeout(timeoutId);
      });
  }

  function updateStatisticsVisibility() {
    if (!statisticsContainer) return;
    const availableItems = Object.values(statistics)
      .map(function (statistic) {
        return statistic.item;
      })
      .filter(Boolean);
    statisticsContainer.hidden = !availableItems.some(function (item) {
      return !item.hidden;
    });
  }

  function renderStatistic(name, value) {
    const statistic = statistics[name];
    if (!statistic || !statistic.item || !statistic.value) return;

    statistic.value.textContent = value;
    statistic.item.hidden = false;
    updateStatisticsVisibility();
  }

  function showUnavailable(error) {
    console.error("Unable to load TUF contribution activity.", error);
    state.textContent = "Contribution activity is unavailable right now. Try again later.";
    state.hidden = false;
    heatmap.hidden = true;
  }

  function renderAllTimeStatistics(data, contributions) {
    const entries = Array.from(contributions.entries())
      .map(function (entry) {
        return { date: entry[0], count: entry[1].count };
      })
      .filter(function (entry) {
        return entry.count > 0;
      })
      .sort(function (first, second) {
        return first.date.localeCompare(second.date);
      });
    const totalContributions = entries.reduce(function (total, entry) {
      return total + entry.count;
    }, 0);
    const activeDays = entries.length;
    const hasCompleteDailyHistory =
      data.view === "all" &&
      data.startDate === data.firstActiveDate &&
      data.endDate === data.lastActiveDate &&
      entries.length > 0 &&
      entries[0].date === data.firstActiveDate &&
      entries[entries.length - 1].date === data.lastActiveDate &&
      Number.isSafeInteger(data.totalSubmissions) &&
      totalContributions === data.totalSubmissions &&
      Number.isSafeInteger(data.totalActiveDays) &&
      activeDays === data.totalActiveDays;

    if (!hasCompleteDailyHistory) {
      console.warn("TUF daily records do not match all-time totals; omitting calculated statistics.");
      return;
    }

    renderStatistic("totalContributions", totalContributions.toLocaleString("en"));
    renderStatistic("activeDays", activeDays.toLocaleString("en"));

    const dayInMilliseconds = 24 * 60 * 60 * 1000;
    let bestStreak = 0;
    let currentStreak = 0;
    let previousDay = null;

    entries.forEach(function (entry) {
      const currentDay = Date.parse(`${entry.date}T00:00:00.000Z`);
      currentStreak =
        previousDay !== null && currentDay - previousDay === dayInMilliseconds
          ? currentStreak + 1
          : 1;
      bestStreak = Math.max(bestStreak, currentStreak);
      previousDay = currentDay;
    });

    if (Number.isSafeInteger(data.longestStreak) && bestStreak === data.longestStreak) {
      renderStatistic("bestStreak", `${bestStreak} ${bestStreak === 1 ? "day" : "days 🔥"}`);
    } else {
      console.warn("TUF daily records do not verify the reported best streak; omitting it.");
    }
  }

  function renderHeatmap(contributions) {
    const dayInMilliseconds = 24 * 60 * 60 * 1000;
    const yearStart = Date.UTC(year, 0, 1);
    const yearEnd = Date.UTC(year, 11, 31);
    const gridStart = yearStart - new Date(yearStart).getUTCDay() * dayInMilliseconds;
    const gridEnd = yearEnd + (6 - new Date(yearEnd).getUTCDay()) * dayInMilliseconds;
    const weekCount = (gridEnd - gridStart + dayInMilliseconds) / (7 * dayInMilliseconds);
    const today = new Date();
    const todayKey = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, "0"),
      String(today.getDate()).padStart(2, "0")
    ].join("-");
    const monthFormatter = new Intl.DateTimeFormat("en", {
      month: "short",
      timeZone: "UTC"
    });
    const dateFormatter = new Intl.DateTimeFormat("en", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC"
    });

    chart.style.setProperty("--week-count", String(weekCount));
    scrollRegion.setAttribute(
      "aria-label",
      `${year} TUF contribution calendar. Scroll horizontally to view all weeks.`
    );
    grid.setAttribute("aria-label", `Daily contribution counts for ${year}`);
    yearLabel.textContent = String(year);

    const monthFragment = document.createDocumentFragment();
    for (let month = 0; month < 12; month += 1) {
      const monthStart = Date.UTC(year, month, 1);
      const weekColumn = Math.floor((monthStart - gridStart) / (7 * dayInMilliseconds));
      const label = document.createElement("span");
      label.textContent = monthFormatter.format(new Date(monthStart));
      label.style.gridColumn = `${weekColumn + 1} / span 4`;
      monthFragment.append(label);
    }
    monthLabels.replaceChildren(monthFragment);

    const dayFragment = document.createDocumentFragment();
    for (let time = gridStart; time <= gridEnd; time += dayInMilliseconds) {
      const date = new Date(time);
      const dateKey = date.toISOString().slice(0, 10);
      const cell = document.createElement("span");
      cell.classList.add("contribution-day");

      if (dateKey < `${year}-01-01` || dateKey > `${year}-12-31`) {
        cell.classList.add("contribution-day-outside");
        cell.setAttribute("aria-hidden", "true");
      } else if (dateKey > todayKey) {
        cell.classList.add("contribution-day-future");
        cell.setAttribute("aria-hidden", "true");
      } else {
        const entry = contributions.get(dateKey);
        const count = entry ? entry.count : 0;
        const level = entry ? entry.level : 0;
        const countLabel = count === 1 ? "contribution" : "contributions";
        const label = `${dateFormatter.format(date)}: ${count} ${countLabel}`;

        cell.dataset.date = dateKey;
        cell.dataset.count = String(count);
        cell.dataset.level = String(level);
        cell.title = label;
        cell.setAttribute("role", "img");
        cell.setAttribute("aria-label", label);
      }

      dayFragment.append(cell);
    }
    grid.replaceChildren(dayFragment);

    state.hidden = true;
    heatmap.hidden = false;
  }

  // Use a distinct cache key so the API edge includes its origin-specific CORS header.
  fetchTufJSON("https://tuf-stats.tashif.codes/ustitvag/heatmap?view=all&client=portfolio")
    .then(function (payload) {
      const data = payload && payload.data;
      if (
        !payload ||
        payload.status !== "success" ||
        payload.platform !== "tuf" ||
        payload.username !== "ustitvag" ||
        !data ||
        data.view !== "all" ||
        data.year !== null ||
        !Array.isArray(data.availableYears) ||
        !data.availableYears.includes(year) ||
        !Array.isArray(data.dailyContributions)
      ) {
        throw new Error("TUF Stats API returned an unexpected all-time heatmap response.");
      }

      const contributions = new Map();
      data.dailyContributions.forEach(function (entry) {
        if (
          !entry ||
          typeof entry.date !== "string" ||
          !/^\d{4}-\d{2}-\d{2}$/.test(entry.date) ||
          !Number.isSafeInteger(entry.count) ||
          entry.count < 0 ||
          !Number.isInteger(entry.level) ||
          entry.level < 0 ||
          entry.level > 4 ||
          (entry.count > 0 && entry.level === 0)
        ) {
          throw new Error("TUF Stats API returned an invalid daily contribution.");
        }

        const date = new Date(`${entry.date}T00:00:00.000Z`);
        if (
          Number.isNaN(date.getTime()) ||
          date.toISOString().slice(0, 10) !== entry.date ||
          contributions.has(entry.date)
        ) {
          throw new Error("TUF Stats API returned an invalid or duplicate date.");
        }

        contributions.set(entry.date, {
          count: entry.count,
          level: entry.level
        });
      });

      renderAllTimeStatistics(data, contributions);
      renderHeatmap(contributions);
    })
    .catch(showUnavailable);

  fetchTufJSON("https://tuf-stats.tashif.codes/ustitvag/contests?client=portfolio")
    .then(function (payload) {
      const data = payload && payload.data;
      if (
        !payload ||
        payload.status !== "success" ||
        payload.platform !== "tuf" ||
        payload.username !== "ustitvag" ||
        !data ||
        !Number.isSafeInteger(data.count) ||
        data.count < 0 ||
        !Array.isArray(data.history)
      ) {
        throw new Error("TUF Stats API returned an invalid contests response.");
      }

      renderStatistic("contests", data.count.toLocaleString("en"));
    })
    .catch(function (error) {
      console.warn("TUF contest data is unavailable; omitting that statistic.", error);
    });
})();

