type Listener = () => void;

/** Avisa a la navegación raíz que la sesión ya no es válida (401). */
class AuthSessionEvents {
  private listeners = new Set<Listener>();
  subscribe(listener: Listener) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
  unauthorized() {
    this.listeners.forEach(listener => listener());
  }
}

export const authSessionEvents = new AuthSessionEvents();
