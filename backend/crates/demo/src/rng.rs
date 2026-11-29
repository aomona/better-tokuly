//! The simulator's random numbers: the same seed gives the same demo.
//!
//! The sequence is part of the demo: an upgrade of a dependency must not
//! change who walks where. So the generator is `rand_xoshiro`'s SplitMix64,
//! whose output is fixed by its algorithm (the crate's generators are
//! value-stable; a test below pins it), and the ranges and shuffles are
//! written here rather than taken from `rand`, whose algorithms may change.
use rand_xoshiro::{
    SplitMix64,
    rand_core::{Rng as _, SeedableRng as _},
};

/// A deterministic stream of random numbers.
#[derive(Debug, Clone)]
pub struct Rng {
    seed: u64,
    generator: SplitMix64,
}

impl Rng {
    pub fn new(seed: u64) -> Self {
        Self { seed, generator: SplitMix64::seed_from_u64(seed) }
    }

    /// A stream of its own for `label`, independent of how much of this one
    /// was used: a bot's walk does not change when its neighbour posts more.
    pub fn fork(&self, label: &str) -> Self {
        // FNV-1a over the label, mixed with the seed.
        let hash = label
            .bytes()
            .fold(0xcbf2_9ce4_8422_2325u64, |hash, byte| (hash ^ u64::from(byte)).wrapping_mul(0x0100_0000_01b3));
        let mut mixed = Self::new(self.seed ^ hash.rotate_left(17));
        Self::new(mixed.draw())
    }

    pub fn draw(&mut self) -> u64 {
        self.generator.next_u64()
    }

    /// A whole number below `bound` (0 when `bound` is 0).
    pub fn below(&mut self, bound: usize) -> usize {
        if bound == 0 { 0 } else { (self.draw() % bound as u64) as usize }
    }

    /// A number in `[0, 1)`.
    pub fn unit(&mut self) -> f64 {
        (self.draw() >> 11) as f64 / (1u64 << 53) as f64
    }

    /// A number in `[low, high)`.
    pub fn between(&mut self, low: f64, high: f64) -> f64 {
        low + (high - low) * self.unit()
    }

    pub fn chance(&mut self, probability: f64) -> bool {
        self.unit() < probability
    }

    /// One of `items`; panics on an empty slice (the pools are constants).
    pub fn pick<'a, T>(&mut self, items: &'a [T]) -> &'a T {
        &items[self.below(items.len())]
    }

    pub fn shuffle<T>(&mut self, items: &mut [T]) {
        for i in (1..items.len()).rev() {
            items.swap(i, self.below(i + 1));
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_same_seed_gives_the_same_numbers() {
        let (mut a, mut b) = (Rng::new(7), Rng::new(7));
        assert_eq!((0..50).map(|_| a.draw()).collect::<Vec<_>>(), (0..50).map(|_| b.draw()).collect::<Vec<_>>());
        assert_ne!(Rng::new(7).draw(), Rng::new(8).draw());
    }

    /// The numbers the demo was built with: a changed generator would move
    /// every bot.
    #[test]
    fn the_sequence_is_the_one_the_demo_was_built_with() {
        let mut rng = Rng::new(7);
        assert_eq!(
            [rng.draw(), rng.draw(), rng.draw()],
            [0x63cb_e1e4_5932_0dd7, 0x044c_3cd7_f43c_661c, 0xe698_4080_bab1_2a02]
        );
        assert_eq!(Rng::new(7).fork("walk").draw(), 0x6220_5c0d_81f7_63e9);
    }

    #[test]
    fn a_fork_does_not_depend_on_what_was_drawn_before() {
        let mut used = Rng::new(7);
        let before = used.fork("walk").draw();
        used.draw();
        assert_eq!(before, used.fork("walk").draw());
        assert_ne!(before, Rng::new(7).fork("chat").draw());
    }

    #[test]
    fn numbers_stay_in_their_ranges() {
        let mut rng = Rng::new(1);
        for _ in 0..1000 {
            assert!(rng.below(7) < 7);
            let x = rng.between(-2.0, 3.0);
            assert!((-2.0..3.0).contains(&x));
        }
        assert_eq!(rng.below(0), 0);
    }
}
