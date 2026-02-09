'use client';
import { useState, ReactNode } from 'react';
import styles from './WizardDialog95.module.css';

export interface WizardStep {
  id: string;
  title: string;
  content: ReactNode;
  validate?: () => boolean;
}

interface WizardDialog95Props {
  title: string;
  steps: WizardStep[];
  onFinish: () => void;
  onCancel: () => void;
  finishLabel?: string;
  sideImage?: ReactNode;
}

export function WizardDialog95({ title, steps, onFinish, onCancel, finishLabel = 'Finish', sideImage }: WizardDialog95Props) {
  const [currentStep, setCurrentStep] = useState(0);
  const isFirst = currentStep === 0;
  const isLast = currentStep === steps.length - 1;

  const goBack = () => setCurrentStep((s) => Math.max(0, s - 1));
  const goNext = () => {
    const step = steps[currentStep];
    if (step.validate && !step.validate()) return;
    setCurrentStep((s) => Math.min(steps.length - 1, s + 1));
  };

  return (
    <div className={styles.wizard}>
      <div className={styles.body}>
        {sideImage && <div className={styles.sidebar}>{sideImage}</div>}
        <div className={styles.content}>
          <h3 className={styles.stepTitle}>{steps[currentStep].title}</h3>
          <hr />
          <div className={styles.stepContent}>{steps[currentStep].content}</div>
        </div>
      </div>
      <hr />
      <div className={styles.footer}>
        <button onClick={onCancel}>Cancel</button>
        <button disabled={isFirst} onClick={goBack}>&lt; Back</button>
        {isLast ? (
          <button onClick={onFinish}>{finishLabel}</button>
        ) : (
          <button onClick={goNext}>Next &gt;</button>
        )}
      </div>
    </div>
  );
}
