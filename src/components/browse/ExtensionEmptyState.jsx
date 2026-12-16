import React from 'react';
import {useNavigate} from 'react-router';
import {Button} from '@/components/ui/button';
import ScreenHeader, {Screen} from '@/components/base/ScreenHeader.jsx';

/** Browse before any source is installed. */
const ExtensionEmptyState = () => {
  const navigate = useNavigate();
  return (
    <Screen>
      <ScreenHeader title="Browse"/>
      <div className="flex flex-col items-start gap-3 py-16">
        <h2 className="text-xl font-bold">No sources yet</h2>
        <p className="max-w-md text-sm text-muted-foreground">
          Sources bring in manga from sites like MangaDex. Install one from a repo and it shows up here, no app update needed.
        </p>
        <Button className="mt-2" onClick={() => navigate('/settings', {state: {tab: 'extension'}})}>Add a source</Button>
      </div>
    </Screen>
  );
};

export default ExtensionEmptyState;
