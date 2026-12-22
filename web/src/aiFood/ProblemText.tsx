import { useTranslation } from 'react-i18next';
import type { AiFoodProblem } from './aiFoodProblem';

export function ProblemText({ problem }: { problem?: AiFoodProblem }) {
  const { t } = useTranslation();
  return problem ? (
    <p role="alert" className="text-sm font-semibold text-link">
      {t(`aiFood.problems.${problem}`)}
    </p>
  ) : null;
}
