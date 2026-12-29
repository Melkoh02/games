// Coming back from a game, its page already shrinks into its card
if (!document.referrer.startsWith(location.origin)) {
  riseIn(document.querySelector(".hub-header"));
  riseIn(document.querySelectorAll(".game"), { delay: 60, stagger: 90 });
  document.querySelectorAll(".game-art").forEach((art, index) => springUp(art, { delay: 160 + index * 90 }));
}
