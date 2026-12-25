export interface Brief {
  name: string
  email: string
  message: string
}

/**
 * Sends the contact form. NOT CONNECTED YET: replace the body with the real request.
 * Resolve once the message has been accepted and throw if it hasn't; ContactForm shows the rest.
 */
export async function sendBrief(_brief: Brief): Promise<void> {
  // Local development only: pretend to send, so the sent state can be seen.
  if (import.meta.dev) return new Promise(resolve => setTimeout(resolve, 900))
  // On a built site, never tell a visitor their message arrived when it didn't.
  throw new Error('The contact form is not connected yet')
}
