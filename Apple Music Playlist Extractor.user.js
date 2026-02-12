// ==UserScript==
// @name         Apple Music Playlist Scraper
// @namespace    http://tampermonkey.net/
// @version      1.3
// @description  Scrapes Song, Artist, and Album using HTML selectors.
// @author       EhrenTheMan
// @match        https://music.apple.com/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=apple.com
// @grant        none
// @license      MIT
// ==/UserScript==

(function() {
    'use strict';

    //Configuration
    const SEPARATOR = ',';
    const CHECK_INTERVAL = 800;

    //State Base Case
    let collectedSongs = new Map();
    let isCollecting = false;
    let collectionInterval = null;

    //UI Creation 
    function createUI() {
        if (document.getElementById('am-scraper-container')) return;

        const container = document.createElement('div');
        container.id = 'am-scraper-container';
        container.style.position = 'fixed';
        container.style.bottom = '20px';
        container.style.right = '20px';
        container.style.zIndex = '9999';
        container.style.backgroundColor = '#1f1f1f';
        container.style.padding = '15px';
        container.style.borderRadius = '10px';
        container.style.boxShadow = '0 4px 6px rgba(0,0,0,0.3)';
        container.style.fontFamily = 'system-ui, -apple-system, sans-serif';
        container.style.color = 'white';
        container.style.display = 'flex';
        container.style.flexDirection = 'column';
        container.style.gap = '10px';
        container.style.minWidth = '220px';

        const title = document.createElement('div');
        title.innerText = '🎵 Scraper v1.3';
        title.style.fontWeight = 'bold';
        title.style.textAlign = 'center';
        container.appendChild(title);

        const counter = document.createElement('div');
        counter.id = 'am-scraper-counter';
        counter.innerText = 'Collected: 0';
        counter.style.fontSize = '12px';
        counter.style.textAlign = 'center';
        counter.style.color = '#aaa';
        container.appendChild(counter);

        const toggleBtn = document.createElement('button');
        toggleBtn.innerText = 'Start Collecting';
        toggleBtn.style.padding = '8px';
        toggleBtn.style.cursor = 'pointer';
        toggleBtn.style.backgroundColor = '#fa2d48';
        toggleBtn.style.color = 'white';
        toggleBtn.style.border = 'none';
        toggleBtn.style.borderRadius = '5px';
        toggleBtn.style.fontWeight = 'bold';
        toggleBtn.onclick = () => toggleCollection(toggleBtn, counter);
        container.appendChild(toggleBtn);

        const downloadBtn = document.createElement('button');
        downloadBtn.innerText = 'Download CSV';
        downloadBtn.style.padding = '8px';
        downloadBtn.style.cursor = 'pointer';
        downloadBtn.style.backgroundColor = '#333';
        downloadBtn.style.color = 'white';
        downloadBtn.style.border = '1px solid #555';
        downloadBtn.style.borderRadius = '5px';
        downloadBtn.onclick = downloadCSV;
        container.appendChild(downloadBtn);

        document.body.appendChild(container);
    }

    //Logic 

    function toggleCollection(btn, counter) {
        if (isCollecting) {
            isCollecting = false;
            clearInterval(collectionInterval);
            btn.innerText = 'Start Collecting';
            btn.style.backgroundColor = '#fa2d48';
        } else {
            isCollecting = true;
            btn.innerText = 'Stop Collecting';
            btn.style.backgroundColor = '#28a745';
            scrapeVisibleSongs(counter);
            collectionInterval = setInterval(() => scrapeVisibleSongs(counter), CHECK_INTERVAL);
        }
    }

    function scrapeVisibleSongs(counterLabel) {
        // Selector based on your uploaded HTML
        const rows = document.querySelectorAll('.songs-list-row');

        rows.forEach(row => {
            try {
                //Title (First Column)
                let title = "";
                const titleEl = row.querySelector('.songs-list-row__song-name');
                if (titleEl) title = cleanText(titleEl.innerText);

                //Artist (Second Column)
                let artist = "";
                // Try the specific column class first
                const artistCol = row.querySelector('.songs-list__col--secondary');
                if (artistCol) {
                    artist = cleanText(artistCol.innerText);
                }
                // Fallback to the link wrapper if column text is messy
                if (!artist) {
                     const artistLink = row.querySelector('.songs-list__col--secondary a');
                     if (artistLink) artist = cleanText(artistLink.innerText);
                }

                //Album (Third Column)
                let album = "";
                const albumCol = row.querySelector('.songs-list__col--tertiary');
                if (albumCol) {
                    album = cleanText(albumCol.innerText);
                }

                //Save if we found a title
                if (title) {
                    //If artist is missing, check the "by-line" UNTESTED!!!
                    if (!artist) {
                        const byLine = row.querySelector('.songs-list-row__by-line');
                        if (byLine) artist = cleanText(byLine.innerText);
                    }

                    const key = `${title}|${artist}`;

                    if (!collectedSongs.has(key)) {
                        collectedSongs.set(key, { title, artist, album });
                        // Optional: Log to console to verify it's working
                        // console.log(`Scraped: ${title} - ${artist} - ${album}`);
                    }
                }
            } catch (e) {
                console.error("Scrape error:", e);
            }
        });

        if (counterLabel) counterLabel.innerText = `Collected: ${collectedSongs.size}`;
    }

    function cleanText(text) {
        if (!text) return "";
        return text.replace(/(\r\n|\n|\r)/gm, " ").trim();
    }

    function downloadCSV() {
        if (collectedSongs.size === 0) {
            alert("No songs collected.");
            return;
        }

        let csvContent = "\uFEFF";
        csvContent += `Title${SEPARATOR}Artist${SEPARATOR}Album\n`;

        collectedSongs.forEach((song) => {
            const title = `"${song.title.replace(/"/g, '""')}"`;
            const artist = `"${song.artist.replace(/"/g, '""')}"`;
            const album = `"${song.album.replace(/"/g, '""')}"`;
            csvContent += `${title}${SEPARATOR}${artist}${SEPARATOR}${album}\n`;
        });

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", "apple_music_export.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    setTimeout(createUI, 2000);


})();

