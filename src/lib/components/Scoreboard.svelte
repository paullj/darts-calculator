<script lang="ts">
	import { findCheckouts, isCheckoutPossible, pointsTillCheckout } from '$lib/checkout';

	type Dart = { score: number; label: string };
	type Turn = { score: number; darts: string };

	let {
		remaining,
		currentDarts,
		history,
		onUndo,
		onReset
	}: {
		remaining: number;
		currentDarts: Dart[];
		history: Turn[];
		onUndo: () => void;
		onReset: () => void;
	} = $props();

	let turnTotal = $derived(currentDarts.reduce((sum, d) => sum + d.score, 0));
	let effectiveRemaining = $derived(remaining - turnTotal);
	let dartsLeft = $derived(3 - currentDarts.length);
	let checkoutPossible = $derived(isCheckoutPossible(effectiveRemaining));
	let tillCheckout = $derived(pointsTillCheckout(effectiveRemaining));
	let checkouts = $derived(
		checkoutPossible
			? findCheckouts(effectiveRemaining).filter((c) => c.darts.length <= dartsLeft)
			: []
	);
</script>

<div class="scoreboard">
	<div class="remaining-score">
		<div class="label">Remaining</div>
		<div class="score">{remaining}</div>
	</div>

	{#if effectiveRemaining > 0}
		<div class="checkout-info">
			{#if checkoutPossible && checkouts.length > 0}
				<div class="checkout-possible">
					<h3>Checkouts for {effectiveRemaining} ({checkouts.length})</h3>
					<div class="checkout-list">
						{#each checkouts.slice(0, 10) as checkout}
							<div class="checkout-option">
								{#each checkout.darts as dart, i}
									{#if i > 0}<span class="arrow">→</span>{/if}
									{#if dart.startsWith('T')}
										<span class="dart">{dart.slice(1)}<span class="badge triple">x3</span></span>
									{:else if dart.startsWith('D')}
										<span class="dart">{dart.slice(1)}<span class="badge double">x2</span></span>
									{:else}
										<span class="dart">{dart}</span>
									{/if}
								{/each}
							</div>
						{/each}
						{#if checkouts.length > 10}
							<div class="checkout-more">+{checkouts.length - 10} more...</div>
						{/if}
					</div>
				</div>
			{:else if tillCheckout > 0}
				<div class="till-checkout">
					<span class="points">{tillCheckout}</span> points till checkout
				</div>
			{:else}
				<div class="no-checkout">No checkout with {dartsLeft} dart{dartsLeft !== 1 ? 's' : ''}</div>
			{/if}
		</div>
	{:else if effectiveRemaining === 0}
		<div class="winner">Game Shot!</div>
	{/if}

	<div class="current-turn">
		<h3>Current Turn</h3>
		<div class="darts-thrown">
			{#each [0, 1, 2] as i}
				<div class="dart-slot" class:filled={currentDarts[i]}>
					{#if currentDarts[i]}
						{@const label = currentDarts[i].label}
						{#if label.startsWith('T')}
							<span class="dart">{label.slice(1)}<span class="badge triple">x3</span></span>
						{:else if label.startsWith('D')}
							<span class="dart">{label.slice(1)}<span class="badge double">x2</span></span>
						{:else}
							<span class="dart">{label}</span>
						{/if}
					{:else}
						-
					{/if}
				</div>
			{/each}
		</div>
		<div class="turn-total">Turn: {turnTotal}</div>
	</div>

	<div class="history">
		<h3>History</h3>
		<div class="history-list">
			{#each history as h}
				<div class="history-item">
					<span class="history-darts">
						{#each h.darts.replace(' (BUST)', '').split(' + ') as dart, i}
							{#if i > 0}<span class="arrow">+</span>{/if}
							{#if dart.startsWith('T')}
								<span class="dart">{dart.slice(1)}<span class="badge triple">x3</span></span>
							{:else if dart.startsWith('D')}
								<span class="dart">{dart.slice(1)}<span class="badge double">x2</span></span>
							{:else}
								<span class="dart">{dart}</span>
							{/if}
						{/each}
						{#if h.darts.includes('BUST')}<span class="bust">BUST</span>{/if}
					</span>
					<span>-{h.score}</span>
				</div>
			{/each}
		</div>
	</div>

	<div class="buttons">
		<button class="btn-undo" onclick={onUndo}>Undo</button>
		<button class="btn-reset" onclick={onReset}>Reset</button>
	</div>
</div>

<style>
	.scoreboard {
		padding: 24px;
		height: 100%;
		display: flex;
		flex-direction: column;
	}
	.remaining-score {
		text-align: center;
		padding: 20px;
		background: #e94560;
		border-radius: 8px;
		margin-bottom: 20px;
	}
	.remaining-score .label {
		font-size: 14px;
		opacity: 0.9;
	}
	.remaining-score .score {
		font-size: 48px;
		font-weight: bold;
		font-family: 'Cardo', serif;
	}
	.checkout-info {
		margin-bottom: 20px;
	}
	.till-checkout {
		text-align: center;
		padding: 15px;
		background: #0f3460;
		border-radius: 8px;
		font-size: 14px;
		color: #94bbe9;
	}
	.till-checkout .points {
		font-size: 24px;
		font-weight: bold;
		color: #fff;
		font-family: 'Cardo', serif;
	}
	.checkout-possible {
		background: #0f3460;
		border-radius: 8px;
		padding: 15px;
	}
	.checkout-possible h3 {
		color: #4ade80;
		margin-bottom: 10px;
		font-size: 14px;
	}
	.checkout-list {
		max-height: 150px;
		overflow-y: auto;
	}
	.checkout-option {
		padding: 6px 10px;
		background: #1a1a2e;
		border-radius: 4px;
		margin-bottom: 4px;
		font-size: 13px;
		display: flex;
		align-items: center;
		gap: 4px;
	}
	.dart {
		display: inline-flex;
		align-items: center;
		gap: 2px;
		font-weight: 500;
	}
	.badge {
		font-size: 9px;
		padding: 1px 4px;
		border-radius: 3px;
		font-weight: bold;
		margin-left: 2px;
	}
	.badge.triple {
		background: #e94560;
		color: #fff;
	}
	.badge.double {
		background: #4ade80;
		color: #1a1a2e;
	}
	.arrow {
		color: #94bbe9;
		margin: 0 2px;
	}
	.checkout-more {
		font-size: 12px;
		color: #94bbe9;
		text-align: center;
		padding-top: 5px;
	}
	.no-checkout {
		text-align: center;
		padding: 15px;
		background: #0f3460;
		border-radius: 8px;
		font-size: 14px;
		color: #f87171;
	}
	.winner {
		text-align: center;
		padding: 20px;
		background: #4ade80;
		color: #1a1a2e;
		border-radius: 8px;
		font-size: 24px;
		font-weight: bold;
		margin-bottom: 20px;
	}
	.current-turn {
		background: #0f3460;
		padding: 20px;
		border-radius: 8px;
		margin-bottom: 20px;
	}
	.current-turn h3 {
		margin-bottom: 15px;
		color: #94bbe9;
	}
	.darts-thrown {
		display: flex;
		gap: 10px;
		margin-bottom: 15px;
	}
	.dart-slot {
		flex: 1;
		background: #1a1a2e;
		padding: 12px;
		border-radius: 6px;
		text-align: center;
		font-weight: bold;
		min-height: 45px;
		display: flex;
		align-items: center;
		justify-content: center;
	}
	.dart-slot.filled {
		background: #e94560;
	}
	.turn-total {
		font-size: 24px;
		text-align: center;
		font-weight: bold;
	}
	.history {
		flex: 1;
		display: flex;
		flex-direction: column;
		min-height: 0;
	}
	.history h3 {
		margin-bottom: 10px;
		color: #94bbe9;
	}
	.history-list {
		flex: 1;
		overflow-y: auto;
	}
	.history-item {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 8px 12px;
		background: #0f3460;
		border-radius: 4px;
		margin-bottom: 5px;
		font-size: 14px;
	}
	.history-darts {
		display: flex;
		align-items: center;
		gap: 4px;
	}
	.bust {
		background: #dc2626;
		color: #fff;
		font-size: 9px;
		padding: 2px 5px;
		border-radius: 3px;
		font-weight: bold;
		margin-left: 6px;
	}
	.buttons {
		display: flex;
		gap: 10px;
		margin-top: 20px;
	}
	button {
		flex: 1;
		padding: 12px;
		border: none;
		border-radius: 6px;
		font-size: 14px;
		font-weight: bold;
		font-family: 'Cardo', serif;
		cursor: pointer;
		transition: transform 0.1s, opacity 0.1s;
	}
	button:hover {
		opacity: 0.9;
		transform: scale(1.02);
	}
	button:active {
		transform: scale(0.98);
	}
	.btn-undo {
		background: #94bbe9;
		color: #1a1a2e;
	}
	.btn-reset {
		background: #e94560;
		color: #fff;
	}
</style>
