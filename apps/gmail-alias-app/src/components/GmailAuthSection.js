import React, { useState, useEffect } from 'react';
import mondaySdk from 'monday-sdk-js';
import { checkGmailAuth, initiateGmailAuth, revokeGmailAuth } from '../services/api';
import './GmailAuthSection.css';

const GmailAuthSection = ({ userId, fontCol, bgCol, onConnectionChange }) => {
  const [authStatus, setAuthStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState(null);
  const monday = mondaySdk();

  useEffect(() => {
    loadAuthStatus();
  }, [userId]);

  const loadAuthStatus = async () => {
    try {
      setError(null);
      
      // Check if userId is available
      if (!userId) {
        console.log('No userId available yet, skipping auth check');
        setAuthStatus({ connected: false });
        setLoading(false);
        return;
      }
      
      // Check backend auth status
      const status = await checkGmailAuth(userId, monday);
      console.log('Auth status from backend:', status);
      
      if (status.connected) {
        setAuthStatus(status);
        if (onConnectionChange) {
          onConnectionChange(true);
        }
        setLoading(false);
        return;
      }
      
      // Also check monday storage
      try {
        const storedAuth = await monday.storage.instance.getItem(`gmail_auth_${userId}`);
        if (storedAuth.data?.value) {
          const authData = JSON.parse(storedAuth.data.value);
          if (authData.connected) {
            setAuthStatus({ ...status, connected: true, email: authData.email });
            if (onConnectionChange) {
              onConnectionChange(true);
            }
            setLoading(false);
            return;
          }
        }
      } catch (storageErr) {
        console.log('Could not check monday storage:', storageErr);
      }
      
      setAuthStatus(status);
      if (onConnectionChange) {
        onConnectionChange(status?.connected || false);
      }
    } catch (err) {
      console.error('Error loading auth status:', err);
      // Don't show error if it's just "No tokens found" - that's normal before first auth
      const errorMessage = err.message || 'Unknown error';
      if (!errorMessage.includes('No tokens found') && 
          !errorMessage.includes('Failed to fetch') &&
          !errorMessage.includes('NetworkError')) {
        setError(errorMessage);
      } else {
        // "Failed to fetch" or "No tokens found" is normal before first connection
        console.log('Normal state: Gmail not connected yet');
      }
      setAuthStatus({ connected: false });
    } finally {
      setLoading(false);
    }
  };

  const handleConnect = async () => {
    try {
      setConnecting(true);
      setError(null);
      
      await initiateGmailAuth(userId, monday);
      
      // Wait a bit for OAuth to complete, then check status multiple times
      console.log('OAuth flow completed, checking auth status...');
      
      // Check immediately
      await loadAuthStatus();
      
      // Check again after 1 second
      setTimeout(async () => {
        await loadAuthStatus();
      }, 1000);
      
      // Check again after 3 seconds (in case tokens are still being stored)
      setTimeout(async () => {
        await loadAuthStatus();
      }, 3000);
      
      // Final check after 5 seconds
      setTimeout(async () => {
        await loadAuthStatus();
      }, 5000);
      
    } catch (err) {
      console.error('Error connecting Gmail:', err);
      setError(err.message || 'Failed to connect Gmail. Please try again.');
      
      // Even if there's an error, check auth status (might have succeeded)
      setTimeout(async () => {
        await loadAuthStatus();
      }, 2000);
    } finally {
      setConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    if (!window.confirm('Are you sure you want to disconnect your Gmail account? This will disable all email automation.')) {
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      await revokeGmailAuth(userId, monday);
      
      // Clear monday storage
      await monday.storage.instance.deleteItem(`gmail_auth_${userId}`);
      
      setAuthStatus({ connected: false });
      
      if (onConnectionChange) {
        onConnectionChange(false);
      }
    } catch (err) {
      console.error('Error disconnecting Gmail:', err);
      setError(err.message || 'Failed to disconnect Gmail. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (loading && !authStatus) {
    return (
      <div style={{ 
        padding: '40px', 
        textAlign: 'center',
        color: fontCol 
      }}>
        <i className="fas fa-spinner fa-spin fa-2x" />
        <div style={{ marginTop: '16px' }}>Loading connection status...</div>
      </div>
    );
  }

  return (
    <div className="gmail-auth-section" style={{ color: fontCol }}>
      <div className="card" style={{ 
        backgroundColor: bgCol,
        border: `1px solid ${fontCol}22`
      }}>
        <div className="card-header" style={{ 
          backgroundColor: bgCol,
          color: fontCol,
          borderBottom: `1px solid ${fontCol}22`
        }}>
          <i className="fas fa-envelope" style={{ marginRight: '8px' }} />
          Gmail Account Connection
        </div>
        <div className="card-body">
          {error && (
            <div className="alert alert-danger" role="alert" style={{
              backgroundColor: 'rgba(226, 68, 92, 0.1)',
              borderColor: '#e2445c',
              color: fontCol
            }}>
              <i className="fas fa-exclamation-circle" style={{ marginRight: '8px' }} />
              {error}
            </div>
          )}

          {authStatus?.connected ? (
            <div>
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '12px',
                marginBottom: '20px',
                padding: '16px',
                backgroundColor: 'rgba(0, 200, 117, 0.1)',
                borderRadius: '8px',
                border: '1px solid rgba(0, 200, 117, 0.3)'
              }}>
                <i className="fas fa-check-circle" style={{ 
                  color: '#00c875',
                  fontSize: '24px'
                }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: '600', marginBottom: '4px' }}>
                    Connected to Gmail
                  </div>
                  <div style={{ fontSize: '14px', opacity: 0.8 }}>
                    {authStatus.email || 'Gmail account connected'}
                  </div>
                </div>
              </div>

              <div style={{ marginTop: '20px' }}>
                <button
                  onClick={handleDisconnect}
                  className="btn btn-outline-danger"
                  disabled={loading}
                  style={{
                    padding: '10px 20px',
                    borderRadius: '6px',
                    border: '1px solid #e2445c',
                    backgroundColor: 'transparent',
                    color: '#e2445c',
                    cursor: loading ? 'not-allowed' : 'pointer',
                    opacity: loading ? 0.6 : 1
                  }}
                >
                  {loading ? (
                    <>
                      <i className="fas fa-spinner fa-spin" style={{ marginRight: '8px' }} />
                      Disconnecting...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-unlink" style={{ marginRight: '8px' }} />
                      Disconnect Gmail
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div>
              <div style={{ 
                marginBottom: '20px',
                padding: '16px',
                backgroundColor: 'rgba(255, 167, 38, 0.1)',
                borderRadius: '8px',
                border: '1px solid rgba(255, 167, 38, 0.3)'
              }}>
                <i className="fas fa-info-circle" style={{ 
                  color: '#ffa726',
                  marginRight: '8px'
                }} />
                <span>Connect your Gmail account to enable email automation from aliases.</span>
              </div>

              <div style={{ marginTop: '20px', display: 'flex', gap: '12px', alignItems: 'center' }}>
                <button
                  onClick={handleConnect}
                  className="btn btn-primary"
                  disabled={connecting || loading}
                  style={{
                    padding: '12px 24px',
                    borderRadius: '6px',
                    backgroundColor: '#0073ea',
                    color: 'white',
                    border: 'none',
                    cursor: (connecting || loading) ? 'not-allowed' : 'pointer',
                    opacity: (connecting || loading) ? 0.6 : 1
                  }}
                >
                  {connecting ? (
                    <>
                      <i className="fas fa-spinner fa-spin" style={{ marginRight: '8px' }} />
                      Connecting...
                    </>
                  ) : (
                    <>
                      <i className="fab fa-google" style={{ marginRight: '8px' }} />
                      Connect Gmail Account
                    </>
                  )}
                </button>
                
                <button
                  onClick={async () => {
                    console.log('Refresh Status clicked');
                    setLoading(true);
                    try {
                      await loadAuthStatus();
                    } catch (err) {
                      console.error('Error refreshing:', err);
                    } finally {
                      setLoading(false);
                    }
                  }}
                  className="btn btn-secondary"
                  disabled={loading}
                  style={{
                    padding: '12px 24px',
                    borderRadius: '6px',
                    backgroundColor: 'transparent',
                    color: fontCol,
                    border: `1px solid ${fontCol}44`,
                    cursor: loading ? 'not-allowed' : 'pointer',
                    opacity: loading ? 0.6 : 1
                  }}
                  title="Refresh connection status"
                >
                  {loading ? (
                    <>
                      <i className="fas fa-spinner fa-spin" style={{ marginRight: '8px' }} />
                      Checking...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-sync-alt" style={{ marginRight: '8px' }} />
                      Refresh Status
                    </>
                  )}
                </button>
              </div>

              <div style={{ 
                marginTop: '16px',
                fontSize: '14px',
                opacity: 0.7,
                lineHeight: '1.6'
              }}>
                <strong>What we'll access:</strong>
                <ul style={{ marginTop: '8px', paddingLeft: '20px' }}>
                  <li>Send emails on your behalf (gmail.send scope)</li>
                  <li>Manage email aliases</li>
                </ul>
                <strong>What we won't access:</strong>
                <ul style={{ marginTop: '8px', paddingLeft: '20px' }}>
                  <li>Read your emails</li>
                  <li>Access your contacts</li>
                  <li>Modify your account settings</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default GmailAuthSection;

