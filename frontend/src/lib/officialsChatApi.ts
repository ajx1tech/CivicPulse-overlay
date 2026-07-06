import { auth } from '@/lib/firebaseClient';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000';

export async function askCivicPulse(question: string): Promise<string> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sign in again to use the chat.');
  }
  const idToken = await user.getIdToken();

  const response = await fetch(`${API_BASE_URL}/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ question }),
  });

  if (!response.ok) {
    const message = await response.text().catch(() => '');
    throw new Error(message || `Chat request failed (${response.status})`);
  }

  const data = await response.json();
  return data.answer as string;
}
