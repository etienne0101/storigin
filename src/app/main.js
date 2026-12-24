import './styles.css';
import { mount } from 'svelte';
import App from './App.svelte';
import { setAtlas } from './model.svelte.js';
import { resume, keepShell } from './studio/workshop.svelte.js';
import { S } from './state.svelte.js';
/* atlas/data.js present: this page is a finished atlas, to read.  Absent: it is the workshop. */
if (window.STORIGIN?.people) setAtlas(window.STORIGIN); else { keepShell(); await resume(); if (new URLSearchParams(location.search).has('workshop')) S.studio = true; }
document.getElementById('app').textContent = '';
mount(App, { target: document.getElementById('app') });
