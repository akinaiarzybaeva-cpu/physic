/* Беттин түсү жылт этпеши үчүн тема биринчи чийүүгө чейин коюлат. */
try { var th = localStorage.getItem('fizoyun-theme'); if (th === 'light' || th === 'dark') document.documentElement.dataset.theme = th; } catch (e) { /* ignore */ }
