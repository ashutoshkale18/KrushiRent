import { useLocalStorage } from './useLocalStorage';

const FAVORITES_KEY = 'kr_favorites';

/**
 * Manages a list of favorited equipment IDs in localStorage.
 * Since user accounts are optional, favorites are entirely client-side.
 */
export function useFavorites() {
  const [favorites, setFavorites] = useLocalStorage<string[]>(FAVORITES_KEY, []);

  const isFavorite = (id: string) => favorites.includes(id);

  const toggle = (id: string) => {
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]
    );
  };

  const add = (id: string) => {
    setFavorites((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const remove = (id: string) => {
    setFavorites((prev) => prev.filter((f) => f !== id));
  };

  const clear = () => setFavorites([]);

  return { favorites, isFavorite, toggle, add, remove, clear };
}
