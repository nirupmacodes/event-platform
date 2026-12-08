import { useState } from 'react';
import { useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { api } from '../../api.js';
import { STEPS } from '../../components/SetupSteps.jsx';

/**
 * Saving logic shared by the editor tabs.
 * @param tab    this tab's id in STEPS
 * @param path   API path after the event, e.g. '/tickets'
 */
export function useSaveEvent(tab, path) {
  const { event, setEvent } = useOutletContext();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [state, setState] = useState({ busy: false, error: '', errors: {}, saved: false });
  const inSetup = params.has('setup');

  async function save(body) {
    setState({ busy: true, error: '', errors: {}, saved: false });
    try {
      const data = await api.put(`/events/${event._id}${path}`, body);
      setEvent(data.event);
      setState({ busy: false, error: '', errors: {}, saved: true });
      if (inSetup) {
        const next = STEPS[STEPS.findIndex((step) => step.id === tab) + 1].id;
        const to = next === 'overview' ? '' : `/${next}`;
        navigate(`/events/${event._id}${to}?setup=1`);
      }
      return data.event;
    } catch (error) {
      setState({ busy: false, error: error.message, errors: error.errors, saved: false });
      return null;
    }
  }

  return { ...state, save, event, saveLabel: inSetup ? 'Save and continue' : 'Save changes' };
}
