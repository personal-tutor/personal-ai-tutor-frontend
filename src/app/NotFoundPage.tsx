import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <p>
      Такої сторінки немає. <Link to="/">На Сьогодні</Link>
    </p>
  );
}
