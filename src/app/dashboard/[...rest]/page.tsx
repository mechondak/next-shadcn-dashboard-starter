import { notFound } from 'next/navigation';

// Unknown dashboard URLs render the in-shell not-found state.
export default function CatchAllPage() { notFound(); }