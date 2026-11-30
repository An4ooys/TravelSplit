import mountain from '../travelsplit/dist/assets/mountains.jpg';
import forest from '../travelsplit/dist/assets/forest.jpg';
import coast from '../travelsplit/dist/assets/italy.jpg';
import japan from '../travelsplit/dist/assets/japan.jpg';

export function forestCover(tripId: string) {
  if (tripId === 'italy') return coast;
  if (tripId === 'japan') return japan;
  if (tripId === 'norway') return '/images/cover-norway.png';
  if (tripId === 'switzerland') return '/images/cover-switzerland.png';
  if (tripId === 'altai') return mountain;
  return forest;
}
