const ADJECTIVES = ['Adorable', 'Brave', 'Bright', 'Bubbly', 'Calm', 'Cheerful', 'Clever', 'Cosmic', 'Cuddly', 'Curious', 'Daring', 'Dazzling', 'Eager', 'Fancy', 'Fearless', 'Fluffy', 'Friendly', 'Funky', 'Gentle', 'Giggly', 'Glorious', 'Happy', 'Humble', 'Jolly', 'Jumpy', 'Kind', 'Lively', 'Lucky', 'Majestic', 'Merry', 'Mighty', 'Nimble', 'Noble', 'Peppy', 'Playful', 'Plucky', 'Polite', 'Quick', 'Quirky', 'Radiant', 'Sassy', 'Shiny', 'Silly', 'Sleepy', 'Snappy', 'Sparkly', 'Spunky', 'Sunny', 'Swift', 'Witty', 'Zany', 'Zesty'];
const ANIMALS = ['Alpaca', 'Badger', 'Beaver', 'Bison', 'Capybara', 'Chameleon', 'Cheetah', 'Chinchilla', 'Dolphin', 'Eagle', 'Ferret', 'Flamingo', 'Fox', 'Gecko', 'Giraffe', 'Hedgehog', 'Hippo', 'Hummingbird', 'Iguana', 'Jaguar', 'Kangaroo', 'Koala', 'Lemur', 'Leopard', 'Llama', 'Lynx', 'Manatee', 'Meerkat', 'Moose', 'Narwhal', 'Ocelot', 'Octopus', 'Otter', 'Owl', 'Panda', 'Panther', 'Parrot', 'Penguin', 'Puffin', 'Quokka', 'Raccoon', 'Seal', 'Sloth', 'Squirrel', 'Tapir', 'Tiger', 'Toucan', 'Turtle', 'Walrus', 'Wombat', 'Yak', 'Zebra'];

const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

/** Adjective + animal, avoiding names already used in the retro when possible. */
export function funkyName(taken: Iterable<string> = []): string {
  const used = new Set(taken);
  for (let i = 0; i < 50; i++) {
    const name = `${pick(ADJECTIVES)} ${pick(ANIMALS)}`;
    if (!used.has(name)) return name;
  }
  return `${pick(ADJECTIVES)} ${pick(ANIMALS)} ${Math.floor(Math.random() * 100)}`;
}
