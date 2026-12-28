import { paths } from '@/shared/routing/paths';
import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <p>
      Такої сторінки немає. <Link to={paths.today}>На Сьогодні</Link>
    </p>
  );
}
