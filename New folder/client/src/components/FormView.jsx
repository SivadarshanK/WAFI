import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { formApi, responseApi } from '../services/api';
import api from '../services/api';
import './FormView.css'; // Import the CSS file

const FormView = () => {
  const { formId } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState(null);
  const [answers, setAnswers] = useState({});
  const [errors, setErrors] = useState({});
  const [notification, setNotification] = useState({ visible: false, message: '', type: 'success' });
  const notificationRef = useRef(null); // Ref for the notification element

  // Focus the notification when it appears
  useEffect(() => {
    if (notification.visible && notificationRef.current) {
      notificationRef.current.focus();
    }
  }, [notification.visible]);

  // Fetch form data
  useEffect(() => {
    const fetchForm = async () => {
      try {
        setLoading(true);
        const formData = await formApi.getFormById(formId);
        setForm(formData.data.data);
      } catch (error) {
        console.error('Error fetching form:', error);
        setNotification({
          visible: true,
          message: 'Error loading form. Please try again.',
          type: 'error'
        });
      } finally {
        setLoading(false);
      }
    };
    fetchForm();
  }, [formId]);

  const handleAnswerChange = (questionId, value) => {
    setAnswers(prevAnswers => ({
      ...prevAnswers,
      [questionId]: value
    }));
    // Clear error when user interacts
    if (errors[questionId]) {
      setErrors(prevErrors => ({
        ...prevErrors,
        [questionId]: null
      }));
    }
  };

  const validateForm = () => {
    if (!form || !form.questions) return false; // Ensure form data is loaded

    const newErrors = {};
    let isValid = true;
    form.questions.forEach(question => {
      const questionId = question._id;
      if (question.required) {
        const answer = answers[questionId];
        let isEmpty = false;
        if (Array.isArray(answer)) {
          isEmpty = answer.length === 0;
        } else {
          isEmpty = !answer || String(answer).trim() === '';
        }

        if (isEmpty) {
          newErrors[questionId] = 'This field is required';
          isValid = false;
        }
      }
    });
    setErrors(newErrors);
    return isValid;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) {
      // Optionally focus the first invalid field
      const firstErrorField = document.querySelector('[aria-invalid="true"]');
      if (firstErrorField) {
        firstErrorField.focus();
      }
      return;
    }

    try {
      setSubmitting(true);
      const responseData = {
        formId: formId,
        answers: Object.entries(answers).map(([questionId, answer]) => ({
          questionId: questionId,
          answer
        }))
      };

      await responseApi.submitResponse(responseData);
      setNotification({
        visible: true,
        message: 'Form submitted successfully!',
        type: 'success'
      });
      setTimeout(() => {
        navigate('/');
      }, 3000); // Give user time to see success message
    } catch (error) {
      console.error('Error submitting form:', error);
      setNotification({
        visible: true,
        message: 'Error submitting form. Please try again.',
        type: 'error'
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseNotification = () => {
    setNotification({ ...notification, visible: false });
  };

  const renderQuestion = (question) => {
    const questionId = question._id;
    const questionText = question.question;
    const isRequired = question.required;
    const errorText = errors[questionId];
    const inputId = `question-${questionId}`;
    const errorId = `error-${questionId}`;
    const descriptionId = `description-${questionId}`; // For potential future descriptions

    const commonInputProps = {
      id: inputId,
      required: isRequired,
      'aria-required': isRequired,
      'aria-invalid': !!errorText,
      'aria-describedby': errorText ? errorId : undefined, // Conditionally add aria-describedby
    };

    switch (question.type) {
      case 'text':
        return (
          <div className="form-group" key={questionId}>
            <label htmlFor={inputId} className="form-label">
              {questionText} {isRequired && <span aria-hidden="true" className="required-asterisk">*</span>}
            </label>
            <input
              type="text"
              {...commonInputProps}
              value={answers[questionId] || ''}
              onChange={(e) => handleAnswerChange(questionId, e.target.value)}
              className={`form-input ${errorText ? 'input-error' : ''}`}
            />
            {errorText && <p id={errorId} className="error-message" role="alert">{errorText}</p>}
          </div>
        );

      case 'multiple-choice': // Single choice radio
        return (
          <fieldset className="form-group" key={questionId} aria-labelledby={`legend-${questionId}`} aria-describedby={errorText ? errorId : undefined}>
            <legend id={`legend-${questionId}`} className="form-label">
              {questionText} {isRequired && <span aria-hidden="true" className="required-asterisk">*</span>}
            </legend>
            {question.options.map((option, index) => {
              const optionId = `${inputId}-option-${index}`;
              return (
                <div key={optionId} className="radio-option">
                  <input
                    type="radio"
                    id={optionId}
                    name={inputId} // Group radios
                    value={option}
                    checked={answers[questionId] === option}
                    onChange={(e) => handleAnswerChange(questionId, e.target.value)}
                    required={isRequired} // Required on each input for validation
                    aria-required={isRequired}
                    aria-invalid={!!errorText} // Invalid state applies to the group
                    className="form-radio"
                  />
                  <label htmlFor={optionId}>{option}</label>
                </div>
              );
            })}
            {errorText && <p id={errorId} className="error-message" role="alert">{errorText}</p>}
          </fieldset>
        );

      case 'checkbox':
        return (
          <fieldset className="form-group" key={questionId} aria-labelledby={`legend-${questionId}`} aria-describedby={errorText ? errorId : undefined}>
            <legend id={`legend-${questionId}`} className="form-label">
              {questionText} {isRequired && <span aria-hidden="true" className="required-asterisk">*</span>}
            </legend>
            {question.options.map((option, index) => {
              const optionId = `${inputId}-option-${index}`;
              const currentAnswers = Array.isArray(answers[questionId]) ? answers[questionId] : [];
              return (
                <div key={optionId} className="checkbox-option">
                  <input
                    type="checkbox"
                    id={optionId}
                    name={inputId} // Use name for grouping if needed, though not strictly required for checkboxes
                    value={option}
                    checked={currentAnswers.includes(option)}
                    onChange={(e) => {
                      const updatedAnswers = e.target.checked
                        ? [...currentAnswers, option]
                        : currentAnswers.filter(item => item !== option);
                      handleAnswerChange(questionId, updatedAnswers);
                    }}
                    // required={isRequired} // Required logic handled by validateForm for group
                    aria-invalid={!!errorText} // Invalid state applies to the group
                    className="form-checkbox"
                  />
                  <label htmlFor={optionId}>{option}</label>
                </div>
              );
            })}
            {/* Add required attribute check in validation for the group */} 
            {errorText && <p id={errorId} className="error-message" role="alert">{errorText}</p>}
          </fieldset>
        );

      case 'dropdown':
        return (
          <div className="form-group" key={questionId}>
            <label htmlFor={inputId} className="form-label">
              {questionText} {isRequired && <span aria-hidden="true" className="required-asterisk">*</span>}
            </label>
            <select
              {...commonInputProps}
              value={answers[questionId] || ''}
              onChange={(e) => handleAnswerChange(questionId, e.target.value)}
              className={`form-select ${errorText ? 'input-error' : ''}`}
            >
              <option value="" disabled>Select an option</option>
              {question.options.map((option, index) => (
                <option key={index} value={option}>
                  {option}
                </option>
              ))}
            </select>
            {errorText && <p id={errorId} className="error-message" role="alert">{errorText}</p>}
          </div>
        );

      default:
        return <p key={questionId}>Unsupported question type: {question.type}</p>;
    }
  };

  if (loading) {
    return (
      <main className="form-view-container">
        <div className="loading-indicator" role="status" aria-live="polite">
          Loading form...
        </div>
      </main>
    );
  }

  if (!form) {
    // Handle case where form is not found after loading (e.g., API error handled by notification)
    // You might want a more specific message here if the fetch failed but loading is false
    return (
      <main className="form-view-container">
        <p>Form could not be loaded.</p>
         {/* Render notification if visible */}
         {notification.visible && (
          <div
            ref={notificationRef}
            className={`notification notification-${notification.type}`}
            role="alert"
            tabIndex="-1" // Make it focusable
            aria-live={notification.type === 'error' ? 'assertive' : 'polite'}
          >
            <p>{notification.message}</p>
            <button onClick={handleCloseNotification} className="close-button" aria-label="Close notification">
              &times;
            </button>
          </div>
        )}
      </main>
    );
  }

  return (
    <main className="form-view-container">
      <header className="form-header">
        <h1>{form.title}</h1>
        {form.description && <p>{form.description}</p>}
      </header>

      {/* Accessible Notification Area */}
      {notification.visible && (
        <div
          ref={notificationRef}
          className={`notification notification-${notification.type}`}
          role="alert" 
          tabIndex="-1" // Make it programmatically focusable
          aria-live={notification.type === 'error' ? 'assertive' : 'polite'}
        >
          <p>{notification.message}</p>
          <button onClick={handleCloseNotification} className="close-button" aria-label="Close notification">
            &times; {/* Use a visually hidden text alternative if preferred */}
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="form-body" noValidate>
        {form.questions.map((question) => renderQuestion(question))}

        <hr className="form-divider" />

        <div className="form-actions">
          <button
            type="submit"
            className="button button-primary"
            disabled={submitting}
            aria-disabled={submitting}
          >
            {submitting ? (
              <span className="submitting-indicator" aria-hidden="true">Submitting...</span>
            ) : (
              'Submit Form'
            )}
            {/* Screen reader announcement for submitting state */} 
            {submitting && <span className="visually-hidden">Submitting form, please wait.</span>}
          </button>
          <button
            type="button" // Prevent default form submission
            className="button button-secondary"
            onClick={() => navigate('/')} // Navigate back
            disabled={submitting}
            aria-disabled={submitting}
          >
            Cancel
          </button>
        </div>
      </form>
    </main>
  );
};

export default FormView; 