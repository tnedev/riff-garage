importScripts('detector.js', 'analyse.js');
onmessage = e => postMessage({ done: Analyse.analyse(e.data.x, e.data.sr, at => postMessage({ at })) });
