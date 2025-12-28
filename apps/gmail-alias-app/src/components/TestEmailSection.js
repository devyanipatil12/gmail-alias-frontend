import React, { useState, useEffect } from 'react';
import mondaySdk from 'monday-sdk-js';
import { getAliases, sendTestEmail } from '../services/api';
import './TestEmailSection.css';

const TestEmailSection = ({ userId, fontCol, bgCol }) => {
  const [aliases, setAliases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [testData, setTestData] = useState({
    aliasId: '',
    to: '',
    subject: '',
    body: ''
  });
  const monday = mondaySdk();

  useEffect(() => {
    loadAliases();
  }, [userId]);

  const loadAliases = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Try backend first
      const backendAliases = await getAliases(userId, monday);
      if (backendAliases.aliases) {
        // Filter only verified aliases
        const verifiedAliases = backendAliases.aliases.filter(
          alias => alias.status === 'verified' || alias.verified
        );
        setAliases(verifiedAliases);
      } else {
        // Fallback to monday storage
        const storedAliases = await monday.storage.instance.getItem(`gmail_aliases_${userId}`);
        if (storedAliases.data?.value) {
          const aliasData = JSON.parse(storedAliases.data.value);
          const verifiedAliases = aliasData.filter(
            alias => alias.status === 'verified' || alias.verified
          );
          setAliases(verifiedAliases);
        }
      }
    } catch (err) {
      console.error('Error loading aliases:', err);
      setError('Failed to load aliases. Please try again.');
      
      // Try monday storage as fallback
      try {
        const storedAliases = await monday.storage.instance.getItem(`gmail_aliases_${userId}`);
        if (storedAliases.data?.value) {
          const aliasData = JSON.parse(storedAliases.data.value);
          const verifiedAliases = aliasData.filter(
            alias => alias.status === 'verified' || alias.verified
          );
          setAliases(verifiedAliases);
        }
      } catch (storageErr) {
        console.error('Error loading from storage:', storageErr);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSendTestEmail = async (e) => {
    e.preventDefault();
    
    if (!testData.aliasId || !testData.to || !testData.subject || !testData.body) {
      setError('Please fill in all fields');
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(testData.to)) {
      setError('Please enter a valid recipient email address');
      return;
    }

    try {
      setSending(true);
      setError(null);
      setSuccess(null);

      const result = await sendTestEmail(
        userId,
        testData.aliasId,
        testData.to,
        testData.subject,
        testData.body,
        monday
      );

      setSuccess(`Test email sent successfully! Message ID: ${result.messageId}`);
      
      // Clear form after successful send
      setTimeout(() => {
        setTestData({
          aliasId: '',
          to: '',
          subject: '',
          body: ''
        });
        setSuccess(null);
      }, 5000);
    } catch (err) {
      console.error('Error sending test email:', err);
      setError(err.message || 'Failed to send test email. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="test-email-section" style={{ color: fontCol }}>
      <div className="card" style={{ 
        backgroundColor: bgCol,
        border: `1px solid ${fontCol}22`
      }}>
        <div className="card-header" style={{ 
          backgroundColor: bgCol,
          color: fontCol,
          borderBottom: `1px solid ${fontCol}22`
        }}>
          <i className="fas fa-paper-plane" style={{ marginRight: '8px' }} />
          Send Test Email
        </div>
        <div className="card-body">
          {error && (
            <div className="alert alert-danger" role="alert" style={{
              backgroundColor: 'rgba(226, 68, 92, 0.1)',
              borderColor: '#e2445c',
              color: fontCol,
              marginBottom: '16px',
              padding: '12px',
              borderRadius: '4px',
              border: '1px solid #e2445c'
            }}>
              <i className="fas fa-exclamation-circle" style={{ marginRight: '8px' }} />
              {error}
            </div>
          )}

          {success && (
            <div className="alert alert-success" role="alert" style={{
              backgroundColor: 'rgba(0, 200, 117, 0.1)',
              borderColor: '#00c875',
              color: fontCol,
              marginBottom: '16px',
              padding: '12px',
              borderRadius: '4px',
              border: '1px solid #00c875'
            }}>
              <i className="fas fa-check-circle" style={{ marginRight: '8px' }} />
              {success}
            </div>
          )}

          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px' }}>
              <i className="fas fa-spinner fa-spin fa-2x" />
              <div style={{ marginTop: '16px' }}>Loading verified aliases...</div>
            </div>
          ) : aliases.length === 0 ? (
            <div style={{ 
              padding: '24px', 
              textAlign: 'center',
              backgroundColor: 'rgba(255, 167, 38, 0.1)',
              borderRadius: '8px',
              border: '1px solid rgba(255, 167, 38, 0.3)'
            }}>
              <i className="fas fa-info-circle" style={{ fontSize: '32px', marginBottom: '12px', color: '#ffa726' }} />
              <div style={{ fontWeight: '600', marginBottom: '8px' }}>
                No Verified Aliases Available
              </div>
              <div style={{ fontSize: '14px', opacity: 0.8 }}>
                Please add and verify at least one alias in the Aliases tab before sending test emails.
              </div>
            </div>
          ) : (
            <form onSubmit={handleSendTestEmail}>
              <div className="mb-3">
                <label htmlFor="testAliasSelect" className="form-label" style={{ fontWeight: '600', marginBottom: '8px' }}>
                  From (Alias) <span style={{ color: '#e2445c' }}>*</span>
                </label>
                <select
                  className="form-select"
                  id="testAliasSelect"
                  value={testData.aliasId}
                  onChange={(e) => setTestData({ ...testData, aliasId: e.target.value })}
                  required
                  style={{
                    backgroundColor: bgCol,
                    color: fontCol,
                    border: `1px solid ${fontCol}33`,
                    padding: '10px',
                    borderRadius: '4px',
                    width: '100%'
                  }}
                >
                  <option value="">Select verified alias...</option>
                  {aliases.map(alias => (
                    <option key={alias.id} value={alias.id}>
                      {alias.email} {alias.displayName ? `(${alias.displayName})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mb-3">
                <label htmlFor="testRecipientEmail" className="form-label" style={{ fontWeight: '600', marginBottom: '8px' }}>
                  To (Recipient Email) <span style={{ color: '#e2445c' }}>*</span>
                </label>
                <input
                  type="email"
                  className="form-control"
                  id="testRecipientEmail"
                  placeholder="recipient@example.com"
                  value={testData.to}
                  onChange={(e) => setTestData({ ...testData, to: e.target.value })}
                  required
                  style={{
                    backgroundColor: bgCol,
                    color: fontCol,
                    border: `1px solid ${fontCol}33`,
                    padding: '10px',
                    borderRadius: '4px',
                    width: '100%'
                  }}
                />
              </div>

              <div className="mb-3">
                <label htmlFor="testSubject" className="form-label" style={{ fontWeight: '600', marginBottom: '8px' }}>
                  Subject <span style={{ color: '#e2445c' }}>*</span>
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="testSubject"
                  placeholder="Test email subject"
                  value={testData.subject}
                  onChange={(e) => setTestData({ ...testData, subject: e.target.value })}
                  required
                  style={{
                    backgroundColor: bgCol,
                    color: fontCol,
                    border: `1px solid ${fontCol}33`,
                    padding: '10px',
                    borderRadius: '4px',
                    width: '100%'
                  }}
                />
              </div>

              <div className="mb-3">
                <label htmlFor="testBody" className="form-label" style={{ fontWeight: '600', marginBottom: '8px' }}>
                  Body <span style={{ color: '#e2445c' }}>*</span>
                </label>
                <textarea
                  className="form-control"
                  id="testBody"
                  rows="6"
                  placeholder="Test email body..."
                  value={testData.body}
                  onChange={(e) => setTestData({ ...testData, body: e.target.value })}
                  required
                  style={{
                    backgroundColor: bgCol,
                    color: fontCol,
                    border: `1px solid ${fontCol}33`,
                    padding: '10px',
                    borderRadius: '4px',
                    width: '100%',
                    fontFamily: 'inherit',
                    resize: 'vertical'
                  }}
                />
                <small className="form-text" style={{ opacity: 0.7, fontSize: '12px', marginTop: '4px' }}>
                  You can use template variables like {'{{item_name}}'}, {'{{status}}'}, {'{{board_name}}'}, etc.
                </small>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={sending}
                style={{
                  padding: '12px 24px',
                  borderRadius: '6px',
                  backgroundColor: '#0073ea',
                  color: 'white',
                  border: 'none',
                  cursor: sending ? 'not-allowed' : 'pointer',
                  opacity: sending ? 0.6 : 1
                }}
              >
                {sending ? (
                  <>
                    <i className="fas fa-spinner fa-spin" style={{ marginRight: '8px' }} />
                    Sending...
                  </>
                ) : (
                  <>
                    <i className="fas fa-paper-plane" style={{ marginRight: '8px' }} />
                    Send Test Email
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default TestEmailSection;

