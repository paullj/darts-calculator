<script lang="ts">
	import { spring } from 'svelte/motion';

	const SEGMENTS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
	const COLORS = { black: '#1a1a1a', white: '#f5f5dc', red: '#e94560', green: '#16a34a' };

	type DartHit = {
		score: number;
		label: string;
		x: number;
		y: number;
	};

	let { onDartThrown, markers = [] }: { onDartThrown: (hit: DartHit) => void; markers: { x: number; y: number }[] } = $props();

	// Hovered segment tracking
	let hoveredPath = $state<string | null>(null);

	// Dart following cursor - layered springs for 3D effect
	let isHovering = $state(false);
	let isThrowing = $state(false);
	let isReloading = $state(false);
	let isClearing = $state(false);
	let clearingDarts = $state<{ x: number; y: number; rotation: number; color: DartColor; offsetX: number; offsetY: number; scale: number; opacity: number; fallRotation: number }[]>([]);
	// Back (flight) - fastest response
	let dartPosition = spring({ x: 0, y: 0 }, { stiffness: 0.15, damping: 0.4 });
	// Middle (barrel) - slightly laggier
	let dartMiddle = spring({ x: 0, y: 0 }, { stiffness: 0.1, damping: 0.35 });
	// Tip - laggiest, trails behind
	let dartTip = spring({ x: 0, y: 0 }, { stiffness: 0.07, damping: 0.3 });
	let dartScale = spring(0.4, { stiffness: 0.3, damping: 0.5 });
	// Separate arc springs - tip leads, back follows
	let dartArcTip = spring(0, { stiffness: 0.3, damping: 0.4 });
	let dartArcMiddle = spring(0, { stiffness: 0.2, damping: 0.35 });
	let dartArcBack = spring(0, { stiffness: 0.15, damping: 0.3 });
	let dartRotation = spring(0, { stiffness: 0.1, damping: 0.3 });

	// Landed darts persist until turn ends
	type DartColor = { main: string; dark: string; light: string };
	let landedDarts = $state<{ x: number; y: number; rotation: number; color: DartColor }[]>([]);

	// Dart colors
	const DART_COLORS = [
		{ name: 'Red', main: '#e94560', dark: '#c62a45', light: '#ff6b8a' },
		{ name: 'Blue', main: '#3b82f6', dark: '#2563eb', light: '#60a5fa' },
		{ name: 'Green', main: '#22c55e', dark: '#16a34a', light: '#4ade80' },
		{ name: 'Purple', main: '#a855f7', dark: '#9333ea', light: '#c084fc' },
		{ name: 'Orange', main: '#f97316', dark: '#ea580c', light: '#fb923c' },
		{ name: 'Yellow', main: '#eab308', dark: '#ca8a04', light: '#facc15' },
	];
	let selectedColor = $state(DART_COLORS[0]);

	// Track previous markers to detect turn end
	let prevMarkersLength = $state(0);

	// Clear landed darts when markers clear (new turn)
	$effect(() => {
		if (prevMarkersLength > 0 && markers.length === 0 && landedDarts.length > 0) {
			animateDartsOut();
		}
		prevMarkersLength = markers.length;
	});

	async function animateDartsOut() {
		isClearing = true;

		// Copy darts to clearing state with animation properties
		clearingDarts = landedDarts.map(d => ({
			...d,
			offsetX: 0,
			offsetY: 0,
			scale: 0.15,
			opacity: 1,
			fallRotation: d.rotation
		}));
		landedDarts = [];

		// Jerk back (pull out motion) - more obvious
		await new Promise(r => setTimeout(r, 50));
		clearingDarts = clearingDarts.map(d => ({
			...d,
			offsetY: -40,
			scale: 0.22
		}));

		// Pause at pulled position
		await new Promise(r => setTimeout(r, 200));

		// Fall down randomly as if dropped on floor
		clearingDarts = clearingDarts.map(d => ({
			...d,
			offsetX: (Math.random() - 0.5) * 150,
			offsetY: 500 + Math.random() * 100,
			scale: 0.1 + Math.random() * 0.05,
			opacity: 0,
			fallRotation: d.rotation + (Math.random() - 0.5) * 720
		}));

		await new Promise(r => setTimeout(r, 500));

		clearingDarts = [];
		isClearing = false;
	}

	function handleMouseMove(e: MouseEvent) {
		if (isThrowing) return;
		const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
		const x = e.clientX - rect.left;
		const y = e.clientY - rect.top;
		dartPosition.set({ x, y });
		dartMiddle.set({ x, y });
		dartTip.set({ x, y });
	}

	function handleMouseEnter() {
		isHovering = true;
		dartScale.set(0.4, { hard: true });
		dartArc.set(0, { hard: true });
	}

	function handleMouseLeave() {
		isHovering = false;
	}

	async function throwDart(targetX: number, targetY: number) {
		isThrowing = true;

		// Arc up - tip goes first (it's in front)
		dartArcTip.set(-35);
		dartArcMiddle.set(-30);
		dartArcBack.set(-25);
		await new Promise(r => setTimeout(r, 100));

		// Fly towards target, shrink, spin, arc down - tip leads down too
		dartPosition.set({ x: targetX, y: targetY }, { stiffness: 0.4, damping: 0.6 });
		dartMiddle.set({ x: targetX, y: targetY }, { stiffness: 0.4, damping: 0.6 });
		dartTip.set({ x: targetX, y: targetY }, { stiffness: 0.4, damping: 0.6 });
		dartScale.set(0.1);
		dartArcTip.set(15);
		dartArcMiddle.set(10);
		dartArcBack.set(5);
		dartRotation.set(720); // 2 full spins

		await new Promise(r => setTimeout(r, 300));

		// Save landed dart with current color and random rotation
		const randomRotation = Math.random() * 360;
		landedDarts = [...landedDarts, { x: targetX, y: targetY, rotation: randomRotation, color: selectedColor }];

		// Reset for next throw after delay
		isThrowing = false;
		isReloading = true;
		dartScale.set(0, { hard: true });
		dartArcTip.set(0, { hard: true });
		dartArcMiddle.set(0, { hard: true });
		dartArcBack.set(0, { hard: true });
		dartRotation.set(0, { hard: true });

		await new Promise(r => setTimeout(r, 500));
		isReloading = false;
		dartScale.set(0.4);
	}

	function createArcPath(innerR: number, outerR: number, startAngle: number, endAngle: number): string {
		const x1 = Math.cos(startAngle) * innerR;
		const y1 = Math.sin(startAngle) * innerR;
		const x2 = Math.cos(endAngle) * innerR;
		const y2 = Math.sin(endAngle) * innerR;
		const x3 = Math.cos(endAngle) * outerR;
		const y3 = Math.sin(endAngle) * outerR;
		const x4 = Math.cos(startAngle) * outerR;
		const y4 = Math.sin(startAngle) * outerR;
		return `M ${x1} ${y1} A ${innerR} ${innerR} 0 0 1 ${x2} ${y2} L ${x3} ${y3} A ${outerR} ${outerR} 0 0 0 ${x4} ${y4} Z`;
	}

	async function handleClick(e: MouseEvent) {
		const target = e.target as SVGElement;
		if (isThrowing || isReloading || isClearing) return;

		const container = (e.currentTarget as SVGSVGElement).parentElement!;
		const rect = container.getBoundingClientRect();
		const clickX = e.clientX - rect.left;
		const clickY = e.clientY - rect.top;

		const x = (clickX / rect.width) * 100;
		const y = (clickY / rect.height) * 100;

		const type = target.dataset.type;
		const baseValue = parseInt(target.dataset.value || '0');
		let score: number, label: string;

		if (!type || type === 'miss') {
			score = 0;
			label = '0';
		} else {
			switch (type) {
				case 'double':
					score = baseValue * 2;
					label = `D${baseValue}`;
					break;
				case 'triple':
					score = baseValue * 3;
					label = `T${baseValue}`;
					break;
				case 'inner-bull':
					score = 50;
					label = 'Bull';
					break;
				case 'outer-bull':
					score = 25;
					label = '25';
					break;
				default:
					score = baseValue;
					label = `${baseValue}`;
			}
		}

		await throwDart(clickX, clickY);
		onDartThrown({ score, label, x, y });
	}

	const segmentAngle = 18;
	const segments = SEGMENTS.map((value, i) => {
		const startAngle = (i * segmentAngle - 99) * Math.PI / 180;
		const endAngle = ((i + 1) * segmentAngle - 99) * Math.PI / 180;
		const labelAngle = (i * segmentAngle - 90) * Math.PI / 180;
		return {
			value,
			startAngle,
			endAngle,
			color1: i % 2 === 0 ? COLORS.red : COLORS.green,
			color2: i % 2 === 0 ? COLORS.black : COLORS.white,
			labelX: Math.cos(labelAngle) * 215,
			labelY: Math.sin(labelAngle) * 215 + 6
		};
	});
</script>

<div class="dartboard-container" onmousemove={handleMouseMove} onmouseenter={handleMouseEnter} onmouseleave={handleMouseLeave}>
	<svg viewBox="-250 -250 500 500" onclick={handleClick}>
		<!-- Miss area (outside board) -->
		<circle cx="0" cy="0" r="250" fill="transparent" data-type="miss" class="miss-area" />
		{#each segments as seg}
			{@const doublePath = createArcPath(170, 190, seg.startAngle, seg.endAngle)}
			{@const outerPath = createArcPath(107, 170, seg.startAngle, seg.endAngle)}
			{@const triplePath = createArcPath(99, 107, seg.startAngle, seg.endAngle)}
			{@const innerPath = createArcPath(16, 99, seg.startAngle, seg.endAngle)}
			<!-- Double ring -->
			<path d={doublePath} fill={seg.color1} data-type="double" data-value={seg.value} class="segment" onmouseenter={() => hoveredPath = doublePath} onmouseleave={() => hoveredPath = null} />
			<!-- Outer single -->
			<path d={outerPath} fill={seg.color2} data-type="single" data-value={seg.value} class="segment" onmouseenter={() => hoveredPath = outerPath} onmouseleave={() => hoveredPath = null} />
			<!-- Triple ring -->
			<path d={triplePath} fill={seg.color1} data-type="triple" data-value={seg.value} class="segment" onmouseenter={() => hoveredPath = triplePath} onmouseleave={() => hoveredPath = null} />
			<!-- Inner single -->
			<path d={innerPath} fill={seg.color2} data-type="single" data-value={seg.value} class="segment" onmouseenter={() => hoveredPath = innerPath} onmouseleave={() => hoveredPath = null} />
			<!-- Label -->
			<text x={seg.labelX} y={seg.labelY} text-anchor="middle" fill="#fff" font-size="18" font-weight="bold" font-family="'Cardo', serif">{seg.value}</text>
		{/each}
		<!-- Outer bull -->
		<circle cx="0" cy="0" r="16" fill={COLORS.green} data-type="outer-bull" data-value="25" class="segment" onmouseenter={() => hoveredPath = 'outer-bull'} onmouseleave={() => hoveredPath = null} />
		<!-- Inner bull -->
		<circle cx="0" cy="0" r="6" fill={COLORS.red} data-type="inner-bull" data-value="50" class="segment" onmouseenter={() => hoveredPath = 'inner-bull'} onmouseleave={() => hoveredPath = null} />

		<!-- Highlight overlay (renders on top) -->
		{#if hoveredPath}
			{#if hoveredPath === 'outer-bull'}
				<circle cx="0" cy="0" r="16" fill="none" class="segment-highlight" />
			{:else if hoveredPath === 'inner-bull'}
				<circle cx="0" cy="0" r="6" fill="none" class="segment-highlight" />
			{:else}
				<path d={hoveredPath} fill="none" class="segment-highlight" />
			{/if}
		{/if}
	</svg>

	{#each markers as marker}
		<div class="dart-marker" style="left: {marker.x}%; top: {marker.y}%"></div>
	{/each}

	{#each landedDarts as dart}
		<div
			class="flying-dart landed"
			style="left: {dart.x}px; top: {dart.y}px;"
		>
			<svg viewBox="0 0 50 50" width="480" height="480" style="transform: scale(0.15) rotate({dart.rotation}deg)">
				<!-- Flight (4 fins) -->
				<path d="M25,0 L28,22 L25,25 L22,22 Z" fill={dart.color.main}/>
				<path d="M50,25 L28,22 L25,25 L28,28 Z" fill={dart.color.dark}/>
				<path d="M25,50 L22,28 L25,25 L28,28 Z" fill={dart.color.main}/>
				<path d="M0,25 L22,28 L25,25 L22,22 Z" fill={dart.color.dark}/>
				<!-- Flight highlights -->
				<path d="M25,8 L27,22 L25,24 L23,22 Z" fill={dart.color.light}/>
				<path d="M42,25 L28,23 L26,25 L28,27 Z" fill={dart.color.light}/>
				<path d="M25,42 L23,28 L25,26 L27,28 Z" fill={dart.color.light}/>
				<path d="M8,25 L22,27 L24,25 L22,23 Z" fill={dart.color.light}/>
				<!-- Center hole -->
				<circle cx="25" cy="25" r="5" fill="transparent"/>
			</svg>
		</div>
	{/each}

	{#each clearingDarts as dart}
		<div
			class="flying-dart clearing"
			style="left: {dart.x + dart.offsetX}px; top: {dart.y + dart.offsetY}px; opacity: {dart.opacity};"
		>
			<svg viewBox="0 0 50 50" width="480" height="480" style="transform: scale({dart.scale}) rotate({dart.fallRotation}deg)">
				<!-- Flight (4 fins) -->
				<path d="M25,0 L28,22 L25,25 L22,22 Z" fill={dart.color.main}/>
				<path d="M50,25 L28,22 L25,25 L28,28 Z" fill={dart.color.dark}/>
				<path d="M25,50 L22,28 L25,25 L28,28 Z" fill={dart.color.main}/>
				<path d="M0,25 L22,28 L25,25 L22,22 Z" fill={dart.color.dark}/>
				<!-- Flight highlights -->
				<path d="M25,8 L27,22 L25,24 L23,22 Z" fill={dart.color.light}/>
				<path d="M42,25 L28,23 L26,25 L28,27 Z" fill={dart.color.light}/>
				<path d="M25,42 L23,28 L25,26 L27,28 Z" fill={dart.color.light}/>
				<path d="M8,25 L22,27 L24,25 L22,23 Z" fill={dart.color.light}/>
				<!-- Center hole -->
				<circle cx="25" cy="25" r="5" fill="transparent"/>
			</svg>
		</div>
	{/each}

	<!-- Color picker -->
	<div class="color-picker">
		{#each DART_COLORS as color}
			<button
				class="color-swatch"
				class:selected={selectedColor === color}
				style="background: {color.main}"
				onclick={() => selectedColor = color}
				title={color.name}
			></button>
		{/each}
	</div>

	{#if (isHovering || isThrowing) && !isReloading && !isClearing}
		<!-- Tip layer (leads the arc) -->
		<div
			class="flying-dart dart-tip"
			style="left: {$dartTip.x}px; top: {$dartTip.y + $dartArcTip}px;"
		>
			<svg viewBox="0 0 50 50" width="480" height="480" style="transform: scale({$dartScale * 0.6}) rotate({$dartRotation}deg)">
				<circle cx="25" cy="25" r="3" fill="#888"/>
				<circle cx="25" cy="25" r="1.5" fill="#aaa"/>
			</svg>
		</div>
		<!-- Middle layer (barrel) -->
		<div
			class="flying-dart dart-middle"
			style="left: {$dartMiddle.x}px; top: {$dartMiddle.y + $dartArcMiddle}px;"
		>
			<svg viewBox="0 0 50 50" width="480" height="480" style="transform: scale({$dartScale * 0.8}) rotate({$dartRotation}deg)">
				<circle cx="25" cy="25" r="6" fill="#1a1a1a"/>
				<circle cx="25" cy="25" r="4" fill="#2a2a2a" stroke="#c0c0c0" stroke-width="1.5"/>
			</svg>
		</div>
		<!-- Back layer (flight, follows the arc) -->
		<div
			class="flying-dart dart-back"
			style="left: {$dartPosition.x}px; top: {$dartPosition.y + $dartArcBack}px;"
		>
			<svg viewBox="0 0 50 50" width="480" height="480" style="transform: scale({$dartScale}) rotate({$dartRotation}deg)">
				<!-- Flight (4 fins) -->
				<path d="M25,0 L28,22 L25,25 L22,22 Z" fill={selectedColor.main}/>
				<path d="M50,25 L28,22 L25,25 L28,28 Z" fill={selectedColor.dark}/>
				<path d="M25,50 L22,28 L25,25 L28,28 Z" fill={selectedColor.main}/>
				<path d="M0,25 L22,28 L25,25 L22,22 Z" fill={selectedColor.dark}/>
				<!-- Flight highlights -->
				<path d="M25,8 L27,22 L25,24 L23,22 Z" fill={selectedColor.light}/>
				<path d="M42,25 L28,23 L26,25 L28,27 Z" fill={selectedColor.light}/>
				<path d="M25,42 L23,28 L25,26 L27,28 Z" fill={selectedColor.light}/>
				<path d="M8,25 L22,27 L24,25 L22,23 Z" fill={selectedColor.light}/>
				<!-- Center hole -->
				<circle cx="25" cy="25" r="5" fill="transparent"/>
			</svg>
		</div>
	{/if}
</div>

<style>
	.dartboard-container {
		position: relative;
		width: 100%;
		height: 100%;
		display: flex;
		justify-content: center;
		align-items: center;
	}
	svg {
		width: min(100%, calc(100vh - 40px));
		height: min(100%, calc(100vh - 40px));
		max-width: 700px;
		max-height: 700px;
		cursor: crosshair;
	}
	.segment {
		stroke: #333;
		stroke-width: 0.5;
	}
	.segment-highlight {
		stroke: #ff8c00;
		stroke-width: 3;
		filter: drop-shadow(0 0 6px #ff8c00) drop-shadow(0 0 12px #ff8c00);
		pointer-events: none;
		animation: pulse-glow 0.8s ease-in-out infinite;
	}
	@keyframes pulse-glow {
		0%, 100% {
			stroke-width: 2;
			filter: drop-shadow(0 0 4px #ff8c00) drop-shadow(0 0 8px #ff8c00);
		}
		50% {
			stroke-width: 4;
			filter: drop-shadow(0 0 8px #ff8c00) drop-shadow(0 0 16px #ff8c00) drop-shadow(0 0 24px #ff6600);
		}
	}
	.miss-area {
		cursor: crosshair;
	}
	.clearing {
		transition: left 0.4s ease-in, top 0.4s ease-in, opacity 0.4s ease-in;
	}
	.clearing svg {
		transition: transform 0.4s ease-in;
	}
	.dart-marker {
		position: absolute;
		width: 12px;
		height: 12px;
		background: #ff6b6b;
		border: 2px solid #fff;
		border-radius: 50%;
		transform: translate(-50%, -50%);
		pointer-events: none;
		box-shadow: 0 0 10px rgba(255, 107, 107, 0.8);
	}
	.flying-dart {
		position: absolute;
		pointer-events: none;
		transform: translate(-50%, -50%);
		filter: drop-shadow(2px 4px 6px rgba(0, 0, 0, 0.4));
		z-index: 10;
	}
	.flying-dart svg {
		display: block;
	}
	.color-picker {
		position: absolute;
		bottom: 10px;
		left: 10px;
		display: flex;
		gap: 6px;
		padding: 6px;
		background: rgba(0, 0, 0, 0.6);
		border-radius: 8px;
	}
	.color-swatch {
		width: 24px;
		height: 24px;
		border-radius: 50%;
		border: 2px solid transparent;
		cursor: pointer;
		transition: transform 0.1s, border-color 0.1s;
	}
	.color-swatch:hover {
		transform: scale(1.15);
	}
	.color-swatch.selected {
		border-color: #fff;
	}
</style>
