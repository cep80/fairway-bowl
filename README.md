# Fairway Bowl

Golf mashed with bowling. Bowl a golf ball at the rack. The flag is the pocket.

A Retro Bowl–style tour career: weeks, money, energy, house, sponsors, cart crew — and a 10-pin rack sitting in front of every cup. Strokes still count vs par. Pins pay extra. Strike the rack on the first shot and it pays a lot.

## Play

1. **New career** or **Driving range**
2. Tap **Bowl** → **Set speed** → **Set hook**
3. Aim at the 1–3 pocket
4. Knock pins for cash, hole out for the card

The range is a short par 3 so you bowl at the rack immediately. Career weeks run the same office loop: rest, train, shop, sign deals, walk the house.

## Run it

```bash
npm install
npm run dev
```

Then open the app in your browser. Career saves in localStorage (`fairway-bowl-v1`).

```bash
npm run build
npm run typecheck
```

## Stack

React 19, TanStack Start, Tailwind v4, Zustand. Canvas 2D hole renderer with bowling hook and pin scatter. No account required.

Built with Grok.
