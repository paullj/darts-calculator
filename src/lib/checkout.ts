// All possible single dart scores
const SINGLES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 25];
const DOUBLES = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40, 50];
const TRIPLES = [3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45, 48, 51, 54, 57, 60];

type Dart = { score: number; label: string };

function getAllDarts(): Dart[] {
	const darts: Dart[] = [];
	for (let i = 1; i <= 20; i++) {
		darts.push({ score: i, label: `${i}` });
		darts.push({ score: i * 2, label: `D${i}` });
		darts.push({ score: i * 3, label: `T${i}` });
	}
	darts.push({ score: 25, label: '25' });
	darts.push({ score: 50, label: 'Bull' });
	return darts;
}

function getDoubles(): Dart[] {
	const doubles: Dart[] = [];
	for (let i = 1; i <= 20; i++) {
		doubles.push({ score: i * 2, label: `D${i}` });
	}
	doubles.push({ score: 50, label: 'Bull' });
	return doubles;
}

const ALL_DARTS = getAllDarts();
const ALL_DOUBLES = getDoubles();

export type Checkout = {
	darts: string[];
	total: number;
};

export function findCheckouts(score: number): Checkout[] {
	if (score < 2 || score > 170) return [];

	const checkouts: Checkout[] = [];
	const seen = new Set<string>();

	// 1 dart checkouts (must be double)
	for (const d of ALL_DOUBLES) {
		if (d.score === score) {
			const key = d.label;
			if (!seen.has(key)) {
				seen.add(key);
				checkouts.push({ darts: [d.label], total: d.score });
			}
		}
	}

	// 2 dart checkouts
	for (const d1 of ALL_DARTS) {
		const remaining = score - d1.score;
		if (remaining < 2) continue;
		for (const d2 of ALL_DOUBLES) {
			if (d2.score === remaining) {
				const key = `${d1.label},${d2.label}`;
				if (!seen.has(key)) {
					seen.add(key);
					checkouts.push({ darts: [d1.label, d2.label], total: score });
				}
			}
		}
	}

	// 3 dart checkouts
	for (const d1 of ALL_DARTS) {
		for (const d2 of ALL_DARTS) {
			const remaining = score - d1.score - d2.score;
			if (remaining < 2) continue;
			for (const d3 of ALL_DOUBLES) {
				if (d3.score === remaining) {
					// Sort first two darts to avoid duplicates like T20,T19 and T19,T20
					const firstTwo = [d1.label, d2.label].sort();
					const key = `${firstTwo[0]},${firstTwo[1]},${d3.label}`;
					if (!seen.has(key)) {
						seen.add(key);
						checkouts.push({ darts: [firstTwo[0], firstTwo[1], d3.label], total: score });
					}
				}
			}
		}
	}

	// Sort by preference: fewer darts first, then by highest doubles
	return checkouts.sort((a, b) => {
		if (a.darts.length !== b.darts.length) return a.darts.length - b.darts.length;
		return 0;
	});
}

export function getMinCheckoutScore(): number {
	return 2; // D1
}

export function getMaxCheckoutScore(): number {
	return 170; // T20 + T20 + Bull
}

export function isCheckoutPossible(score: number): boolean {
	if (score < 2 || score > 170) return false;
	// Score of 169 and 168 and 166, 165, 163, 162, 159 are impossible
	const impossible = [169, 168, 166, 165, 163, 162, 159];
	return !impossible.includes(score);
}

export function pointsTillCheckout(score: number): number {
	if (score <= 170) return 0;
	return score - 170;
}
