import {useLayoutEffect, useRef, useState} from 'react';
import {Edit3} from 'lucide-react';
import {
  fitProjectName,
  measureProjectNameWidth,
  PROJECT_NAME_FIELD_MAX,
  type ProjectNameFit,
} from './projectNameFit';

/**
 * Champ du nom du projet dans la barre du haut de l'éditeur.
 *
 * La largeur du champ suit la longueur du nom (voir projectNameFit.ts) :
 * un nom court n'a plus un champ démesuré, un nom long a la place qu'il
 * lui faut, et si le nom dépasse la place disponible, la taille du texte
 * se réduit juste assez pour l'afficher en entier. Pendant la saisie, le
 * champ s'élargit pour rester confortable à modifier.
 */
export default function ProjectNameField({
  name,
  onChange,
}: {
  name: string;
  onChange: (value: string) => void;
}) {
  const labelRef = useRef<HTMLLabelElement>(null);
  const [editing, setEditing] = useState(false);
  const [fit, setFit] = useState<ProjectNameFit>(() =>
    fitProjectName(measureProjectNameWidth(name), PROJECT_NAME_FIELD_MAX),
  );

  useLayoutEffect(() => {
    const label = labelRef.current;
    if (!label) return;
    const parent = label.parentElement;
    const compute = () => {
      let available = PROJECT_NAME_FIELD_MAX;
      if (parent) {
        const gap = parseFloat(getComputedStyle(parent).columnGap) || 0;
        let others = 0;
        let visible = 0;
        for (const child of Array.from(parent.children)) {
          const width = (child as HTMLElement).getBoundingClientRect().width;
          if (width > 0) {
            visible += 1;
            if (child !== label) others += width;
          }
        }
        available = parent.clientWidth - others - gap * Math.max(0, visible - 1);
      }
      const next = fitProjectName(measureProjectNameWidth(name), available, editing);
      setFit(current =>
        current.fieldWidth === next.fieldWidth && current.fontSize === next.fontSize ? current : next,
      );
    };
    compute();
    const observer =
      typeof ResizeObserver !== 'undefined' && parent ? new ResizeObserver(compute) : null;
    if (observer && parent) observer.observe(parent);
    window.addEventListener('resize', compute);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', compute);
    };
  }, [name, editing]);

  return (
    <label ref={labelRef} className="nv-v3-name" title="Nom du projet" style={{width: fit.fieldWidth}}>
      <Edit3 size={14} aria-hidden="true" />
      <input
        aria-label="Nom du projet"
        value={name}
        style={{fontSize: fit.fontSize}}
        onFocus={() => setEditing(true)}
        onBlur={() => setEditing(false)}
        onChange={event => onChange(event.target.value)}
      />
    </label>
  );
}
