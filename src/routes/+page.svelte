<script lang="ts">
	import Dartboard from '$lib/components/Dartboard.svelte';
	import Scoreboard from '$lib/components/Scoreboard.svelte';

	const STARTING_SCORE = 501;

	type Dart = { score: number; label: string };
	type Marker = { x: number; y: number };
	type Turn = { score: number; darts: string };

	let remaining = $state(STARTING_SCORE);
	let currentDarts = $state<Dart[]>([]);
	let markers = $state<Marker[]>([]);
	let history = $state<Turn[]>([]);

	function handleDartThrown(hit: { score: number; label: string; x: number; y: number }) {
		if (currentDarts.length >= 3 || remaining === 0) return;

		currentDarts = [...currentDarts, { score: hit.score, label: hit.label }];
		markers = [...markers, { x: hit.x, y: hit.y }];

		if (currentDarts.length === 3) {
			setTimeout(finishTurn, 500);
		}
	}

	function finishTurn() {
		const turnScore = currentDarts.reduce((sum, d) => sum + d.score, 0);
		const turnLabels = currentDarts.map((d) => d.label).join(' + ');
		const newRemaining = remaining - turnScore;

		// Check for bust (below 0, exactly 1, or didn't finish on double when at 0)
		if (newRemaining < 0 || newRemaining === 1) {
			// Bust - score doesn't count
			history = [{ score: 0, darts: `${turnLabels} (BUST)` }, ...history];
		} else {
			remaining = newRemaining;
			history = [{ score: turnScore, darts: turnLabels }, ...history];
		}

		currentDarts = [];
		markers = [];
	}

	function handleUndo() {
		if (currentDarts.length > 0) {
			currentDarts = currentDarts.slice(0, -1);
			markers = markers.slice(0, -1);
		} else if (history.length > 0) {
			const [lastTurn, ...rest] = history;
			// Only restore score if it wasn't a bust
			if (!lastTurn.darts.includes('BUST')) {
				remaining += lastTurn.score;
			}
			history = rest;
		}
	}

	function handleReset() {
		remaining = STARTING_SCORE;
		currentDarts = [];
		markers = [];
		history = [];
	}
</script>

<main>
	<div class="dartboard-area">
		<Dartboard onDartThrown={handleDartThrown} {markers} />
	</div>
	<aside class="sidebar">
		<Scoreboard {remaining} {currentDarts} {history} onUndo={handleUndo} onReset={handleReset} />
	</aside>
</main>

<style>
	main {
		display: flex;
		height: 100vh;
		overflow: hidden;
	}
	.dartboard-area {
		flex: 1;
		display: flex;
		justify-content: center;
		align-items: center;
		padding: 20px;
		overflow: hidden;
	}
	.sidebar {
		width: 350px;
		flex-shrink: 0;
		height: 100vh;
		overflow-y: auto;
		background: #16213e;
		border-left: 1px solid #0f3460;
	}
</style>
