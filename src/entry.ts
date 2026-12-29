if (location.hash === "#market") import("./main");
else import("./festival/app");
window.addEventListener("hashchange", () => location.reload());
