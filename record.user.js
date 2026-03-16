// ==UserScript==
// @name         Record Tool
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  Say goodbye to forgotten clips
// @author       BlueEL
// @match        https://*diep.io/*
// @icon         https://diep.chat/home/favicon.png
// @grant        none
// ==/UserScript==

(function () {
    "use strict";

    class Record {

        constructor() {

            this.recorder = null;
            this.stream = null;
            this.chunks = [];

            this.isRecording = false;
            this.isPaused = false;

            this.startStopBtn = null;
            this.pauseResumeBtn = null;

            this.icons = {
                start: `<svg viewBox="0 0 24 24"><polygon points="6,4 20,12 6,20"/></svg>`,
                stop: `<svg viewBox="0 0 24 24"><rect x="5" y="5" width="14" height="14"/></svg>`,
                pause: `<svg viewBox="0 0 24 24"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>`,
                resume: `<svg viewBox="0 0 24 24"><polygon points="6,4 20,12 6,20"/></svg>`
            };

            this.createUI();
        }

        getCanvas() {
            return document.querySelector("canvas");
        }

        getSupportedCodec() {

            const codecs = [
                "video/webm;codecs=vp9",
                "video/webm;codecs=vp8",
                "video/webm"
            ];

            for (const c of codecs) {
                if (MediaRecorder.isTypeSupported(c)) return c;
            }

            return "";
        }

        showCountdown(callback) {

            const overlay = document.createElement("div");
            overlay.id = "recCountdown";

            const text = document.createElement("div");
            text.id = "recCountdownText";

            overlay.appendChild(text);
            document.body.appendChild(overlay);

            overlay.style.cssText = `
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                display: flex;
                align-items: center;
                justify-content: center;
                z-index: 9999999;
                pointer-events: none;
                background: rgba(0,0,0,0.45);
            `;

            const steps = ["3", "2", "1", "● REC"];
            let i = 0;
            const stepDuration = 800; // ms

            const playStep = () => {
                text.textContent = steps[i];
                text.classList.remove("animate");
                void text.offsetWidth;
                text.classList.add("animate");

                i++;

                if (i < steps.length) {
                    setTimeout(playStep, stepDuration);
                }
                
                else {
                    setTimeout(() => {
                        overlay.remove();
                        callback();
                    }, Math.round(stepDuration / 1.2));
                }
            };

            playStep();
        }

        startRecording() {
            try {
                this.startStopBtn.classList.add('starting');
            } catch (e) {}

            this.showCountdown(() => {
                
                const canvas = this.getCanvas();
                if (!canvas) {
                    alert("Record is not Available.");
                    return;
                }

                const codec = this.getSupportedCodec();
                this.stream = canvas.captureStream(60);

                this.recorder = new MediaRecorder(this.stream, {
                    mimeType: codec,
                    videoBitsPerSecond: 150000000
                });

                this.chunks = [];

                this.recorder.ondataavailable = e => {
                    if (e.data.size > 0) this.chunks.push(e.data);
                };

                this.recorder.onstop = () => {
                    const blob = new Blob(this.chunks, { type: "video/webm" });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");

                    a.href = url;
                    a.download = "diepio_recording.webm";
                    a.click();

                    this.chunks = [];
                };

                this.recorder.start();

                try {
                    this.startStopBtn.classList.remove('starting');
                } catch (e) {}

                this.isRecording = true;
                this.updateButtons();
            });
        }

        pauseRecording() {
            if (this.recorder && this.recorder.state === "recording") {
                this.recorder.pause();
                this.isPaused = true;
                this.updateButtons();
            }
        }

        resumeRecording() {
            if (this.recorder && this.recorder.state === "paused") {
                this.recorder.resume();
                this.isPaused = false;
                this.updateButtons();
            }
        }

        stopRecording() {
            if (this.recorder) {
                this.recorder.stop();
                this.isRecording = false;
                this.isPaused = false;
                this.updateButtons();
            }
        }

        updateButtons() {
            if (this.isRecording) {
                this.startStopBtn.innerHTML = this.icons.stop;
                this.startStopBtn.className = "recBtn stop";
            }
            else {
                this.startStopBtn.innerHTML = this.icons.start;
                this.startStopBtn.className = "recBtn start";
            }
            if (this.isPaused) {
                this.pauseResumeBtn.innerHTML = this.icons.resume;
                this.pauseResumeBtn.className = "recBtn resume";
            }
            else {
                this.pauseResumeBtn.innerHTML = this.icons.pause;
                this.pauseResumeBtn.className = "recBtn pause";
            }
        }

        createUI() {
            const style = document.createElement("style");
            style.textContent = `
            #recorderPanel{
                position: fixed;
                top: 20px;
                right: 20px;
                z-index: 999999;
                --collapsed-width: 56px;
                display: flex;
                gap: 10px;
                padding: 12px;
                border-radius: 14px;
                background: rgba(25,25,25,0.1);
                backdrop-filter: blur(10px);
                box-shadow: 0 10px 25px rgba(0,0,0,0.4);
                width: var(--expanded-width);
                overflow: hidden;
                transition: width .35s cubic-bezier(.2,.9,.2,1), padding .3s ease, box-shadow .2s ease;
            }

            .recBtn{
                position: relative;
                overflow: hidden;
                width: 44px;
                height: 44px;
                display: flex;
                align-items: center;
                justify-content: center;
                border-radius: 10px;
                cursor: pointer;
                background: rgba(255,255,255,0.05);
                transition: transform .18s ease, opacity .18s ease;
            }

            .recBtn svg{
                width: 22px;
                height: 22px;
                fill: white;
                position: relative;
                z-index: 2;
            }

            .recBtn::before{
                content: "";
                position: absolute;
                width: 0;
                height: 0;
                border-radius: 50%;
                top: 50%;
                left: 50%;
                transform: translate(-50%,-50%);
                transition: width .35s ease,height .35s ease;
                z-index: 1;
            }

            .recBtn:hover::before{
                width: 120px;
                height: 120px;
            }

            .start::before{
                background: #2bbd45;
            }

            .pause::before{
                background: #c9a622;
            }

            .resume::before{
                background: #2b7ed6;
            }

            .stop::before{
                background: #b32626;
            }

            .recBtn.start.starting::after{
                content: "";
                position: absolute;
                width: 10px;
                height: 10px;
                border-radius: 50%;
                background: #b32626;
                right: 8px;
                bottom: 8px;
                z-index: 3;
                box-shadow: 0 0 0 rgba(179,38,38,0.7);
                animation: recPulse 1.2s infinite ease-out;
            }

            @keyframes recPulse{
                0%{ box-shadow: 0 0 0 0 rgba(179,38,38,0.9); }
                70%{ box-shadow: 0 0 0 18px rgba(179,38,38,0); }
                100%{ box-shadow: 0 0 0 0 rgba(179,38,38,0); }
            }

            #recCountdown{
                pointer-events: none;
            }

            #recCountdownText{
                font-size: 120px;
                font-weight: 700;
                color: white;
                font-family: sans-serif;
                text-shadow: 0 10px 40px rgba(0,0,0,0.6);
                opacity: 0;
                filter: blur(12px);
                transform: scale(0.6);
            }

            #recCountdownText.animate{
                animation: recCountdownAnim 0.95s forwards;
            }

            @keyframes recCountdownAnim{
                0%{ opacity:0; filter:blur(12px); transform:scale(0.6); }
                20%{ opacity:1; filter:blur(0); transform:scale(1); }
                80%{ opacity:1; filter:blur(0); transform:scale(1.15); }
                100%{ opacity:0; filter:blur(10px); transform:scale(1.35); }
            }

            #recorderPanel.collapsed{
                width: 0;
                padding-left: 0;
                padding-right: 0;
                box-shadow: none;
                transition: width .35s cubic-bezier(.2,.9,.2,1), padding .2s ease, box-shadow .2s ease, opacity .2s ease;
                opacity: 0;
                pointer-events: none;
                overflow: hidden;
            }

            #recorderPanel.collapsed .recBtn{
                opacity: 0;
                transform: translateX(8px);
                pointer-events: none;
            }

            #recorderPanel{
                opacity: 1;
                pointer-events: auto;
            }
            `;

            document.head.appendChild(style);

            const panel = document.createElement("div");
            panel.id = "recorderPanel";

            this.startStopBtn = document.createElement("div");
            this.startStopBtn.className = "recBtn start";
            this.startStopBtn.innerHTML = this.icons.start;

            this.startStopBtn.onclick = () => {
                if (!this.isRecording) this.startRecording();
                else this.stopRecording();
            };

            this.pauseResumeBtn = document.createElement("div");
            this.pauseResumeBtn.className = "recBtn pause";
            this.pauseResumeBtn.innerHTML = this.icons.pause;

            this.pauseResumeBtn.onclick = () => {
                if (!this.isRecording) return;
                if (this.isPaused) this.resumeRecording();
                else this.pauseRecording();
            };

            panel.appendChild(this.startStopBtn);
            panel.appendChild(this.pauseResumeBtn);
            document.body.appendChild(panel);

            setTimeout(() => {
                try { panel.classList.add('collapsed'); } catch (e) {}
            }, 1000);

            let collapseTimeout = null;
            const collapse = () => { panel.classList.add('collapsed'); };
            const expand = () => { panel.classList.remove('collapsed'); };

            panel.addEventListener('mouseenter', () => {
                if (collapseTimeout) { clearTimeout(collapseTimeout); collapseTimeout = null; }
                expand();
            });

            panel.addEventListener('mouseleave', () => {
                if (collapseTimeout) clearTimeout(collapseTimeout);
                collapseTimeout = setTimeout(collapse, 600);
            });

            let nearTimeout = null;
            window.addEventListener('mousemove', (ev) => {
                try {
                    const threshold = 80;
                    const near = ev.clientX >= (window.innerWidth - threshold);
                    if (near) {
                        if (nearTimeout) { clearTimeout(nearTimeout); nearTimeout = null; }
                        expand();
                    } else {
                        if (nearTimeout) clearTimeout(nearTimeout);
                        nearTimeout = setTimeout(() => {
                            if (!panel.matches(':hover')) collapse();
                        }, 700);
                    }
                } catch (e) {}
            });
        }
    }

    window.addEventListener("load", () => {
        new Record();
    });

})();
