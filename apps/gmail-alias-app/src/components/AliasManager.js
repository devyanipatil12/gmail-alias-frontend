import React, { useState, useEffect } from 'react';
import mondaySdk from 'monday-sdk-js';
import { getAliases, addAlias, verifyAlias, deleteAlias, resendVerification } from '../services/api';
import './AliasManager.css';

const AliasManager = ({ userId, fontCol, bgCol, gmailConnected }) => {
  const [aliases, setAliases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [newAlias, setNewAlias] = useState({ email: '', displayName: '' });
  const [verifyingAlias, setVerifyingAlias] = useState(null);
  const [verificationCode, setVerificationCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(null);
  const monday = mondaySdk();

  useEffect(() => {
    if (gmailConnected) {
      loadAliases();
    }
  }, [userId, gmailConnected]);

  const loadAliases = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Try backend first
      const backendAliases = await getAliases(userId, monday);
      if (backendAliases.aliases) {
        setAliases(backendAliases.aliases);
      } else {
        // Fallback to monday storage
        const storedAliases = await monday.storage.instance.getItem(`gmail_aliases_${userId}`);
        if (storedAliases.data?.value) {
          const aliasData = JSON.parse(storedAliases.data.value);
          setAliases(aliasData);
        }
      }
    } catch (err) {
      console.error('Error loading aliases:', err);
      setError(err.message);
      
      // Try monday storage as fallback
      try {
        const storedAliases = await monday.storage.instance.getItem(`gmail_aliases_${userId}`);
        if (storedAliases.data?.value) {
          const aliasData = JSON.parse(storedAliases.data.value);
          setAliases(aliasData);
        }
      } catch (storageErr) {
        console.error('Error loading from storage:', storageErr);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAddAlias = async (e) => {
    e.preventDefault();
    
    if (!newAlias.email || !newAlias.email.includes('@')) {
      setError('Please enter a valid email address');
      return;
    }

    try {
      setAdding(true);
      setError(null);
      setSuccess(null);

      const result = await addAlias(userId, {
        email: newAlias.email.trim(),
        displayName: newAlias.displayName.trim() || newAlias.email.trim()
      }, monday);

      // Save to monday storage
      const updatedAliases = [...aliases, result.alias];
      await monday.storage.instance.setItem(
        `gmail_aliases_${userId}`,
        JSON.stringify(updatedAliases)
      );

      setAliases(updatedAliases);
      setNewAlias({ email: '', displayName: '' });
      setSuccess(`Alias ${result.alias.email} added successfully. We've sent a verification code to this alias. Please check your inbox.`);
      
      // Auto-refresh after 3 seconds
      setTimeout(() => {
        loadAliases();
      }, 3000);
    } catch (err) {
      console.error('Error adding alias:', err);
      setError(err.message || 'Failed to add alias. Please try again.');
    } finally {
      setAdding(false);
    }
  };

  const handleVerifyAlias = async (aliasId) => {
    // Open verification modal
    setVerifyingAlias(aliasId);
    setVerificationCode('');
    setError(null);
    setSuccess(null);
  };

  const handleSubmitVerification = async (e) => {
    e.preventDefault();
    
    if (!verificationCode || verificationCode.length !== 6 || !/^\d+$/.test(verificationCode)) {
      setError('Please enter a valid 6-digit code');
      return;
    }

    try {
      setVerifying(true);
      setError(null);
      setSuccess(null);

      const result = await verifyAlias(userId, verifyingAlias, verificationCode, monday);
      
      if (result.verified) {
        // Update in monday storage
        const updatedAliases = aliases.map(alias => 
          alias.id === verifyingAlias 
            ? { ...alias, status: 'verified', verified_at: new Date().toISOString() }
            : alias
        );
        await monday.storage.instance.setItem(
          `gmail_aliases_${userId}`,
          JSON.stringify(updatedAliases)
        );

        setAliases(updatedAliases);
        setSuccess('Alias verified successfully!');
        setVerifyingAlias(null);
        setVerificationCode('');
        
        // Refresh list
        setTimeout(() => {
          loadAliases();
        }, 1000);
      }
    } catch (err) {
      console.error('Error verifying alias:', err);
      setError(err.message || 'Failed to verify alias. Please check the code and try again.');
    } finally {
      setVerifying(false);
    }
  };

  const handleCloseVerificationModal = () => {
    setVerifyingAlias(null);
    setVerificationCode('');
    setError(null);
  };

  const handleDeleteAlias = async (aliasId) => {
    if (!window.confirm('Are you sure you want to delete this alias? This will remove it from all recipes.')) {
      return;
    }

    try {
      setError(null);
      setSuccess(null);

      await deleteAlias(userId, aliasId, monday);
      
      // Update monday storage
      const updatedAliases = aliases.filter(alias => alias.id !== aliasId);
      await monday.storage.instance.setItem(
        `gmail_aliases_${userId}`,
        JSON.stringify(updatedAliases)
      );

      setAliases(updatedAliases);
      setSuccess('Alias deleted successfully.');
    } catch (err) {
      console.error('Error deleting alias:', err);
      setError(err.message || 'Failed to delete alias.');
    }
  };

  const handleResendVerification = async (aliasId) => {
    try {
      setResending(aliasId);
      setError(null);
      setSuccess(null);

      await resendVerification(userId, aliasId, monday);
      
      setSuccess('Verification code sent successfully! Please check your email.');
      
      // Refresh list after a moment
      setTimeout(() => {
        loadAliases();
      }, 2000);
    } catch (err) {
      console.error('Error resending verification:', err);
      setError(err.message || 'Failed to resend verification code.');
    } finally {
      setResending(null);
    }
  };

  if (!gmailConnected) {
    return (
      <div style={{ 
        padding: '40px', 
        textAlign: 'center',
        color: fontCol 
      }}>
        <i className="fas fa-exclamation-triangle" style={{ fontSize: '48px', marginBottom: '16px', opacity: 0.5 }} />
        <div style={{ fontSize: '18px', marginBottom: '8px' }}>Gmail Not Connected</div>
        <div style={{ fontSize: '14px', opacity: 0.7 }}>
          Please connect your Gmail account first to manage aliases.
        </div>
      </div>
    );
  }

  return (
    <div className="alias-manager" style={{ color: fontCol }}>
      <div className="card" style={{ 
        backgroundColor: bgCol,
        border: `1px solid ${fontCol}22`,
        marginBottom: '24px'
      }}>
        <div className="card-header" style={{ 
          backgroundColor: bgCol,
          color: fontCol,
          borderBottom: `1px solid ${fontCol}22`
        }}>
          <i className="fas fa-plus-circle" style={{ marginRight: '8px' }} />
          Add New Alias
        </div>
        <div className="card-body">
          {error && (
            <div className="alert alert-danger" role="alert" style={{
              backgroundColor: 'rgba(226, 68, 92, 0.1)',
              borderColor: '#e2445c',
              color: fontCol,
              marginBottom: '16px'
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
              marginBottom: '16px'
            }}>
              <i className="fas fa-check-circle" style={{ marginRight: '8px' }} />
              {success}
            </div>
          )}

          <form onSubmit={handleAddAlias}>
            <div className="mb-3">
              <label htmlFor="aliasEmail" className="form-label" style={{ fontWeight: '600', marginBottom: '8px' }}>
                Email Address <span style={{ color: '#e2445c' }}>*</span>
              </label>
              <input
                type="email"
                className="form-control"
                id="aliasEmail"
                placeholder="alias@example.com"
                value={newAlias.email}
                onChange={(e) => setNewAlias({ ...newAlias, email: e.target.value })}
                required
                style={{
                  backgroundColor: bgCol,
                  color: fontCol,
                  border: `1px solid ${fontCol}33`
                }}
              />
              <small className="form-text" style={{ opacity: 0.7, fontSize: '12px', marginTop: '4px' }}>
                Enter the Gmail alias email address you want to use
              </small>
            </div>

            <div className="mb-3">
              <label htmlFor="aliasDisplayName" className="form-label" style={{ fontWeight: '600', marginBottom: '8px' }}>
                Display Name (Optional)
              </label>
              <input
                type="text"
                className="form-control"
                id="aliasDisplayName"
                placeholder="My Alias"
                value={newAlias.displayName}
                onChange={(e) => setNewAlias({ ...newAlias, displayName: e.target.value })}
                style={{
                  backgroundColor: bgCol,
                  color: fontCol,
                  border: `1px solid ${fontCol}33`
                }}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={adding}
              style={{
                padding: '10px 20px',
                borderRadius: '6px',
                backgroundColor: '#0073ea',
                color: 'white',
                border: 'none',
                cursor: adding ? 'not-allowed' : 'pointer',
                opacity: adding ? 0.6 : 1
              }}
            >
              {adding ? (
                <>
                  <i className="fas fa-spinner fa-spin" style={{ marginRight: '8px' }} />
                  Adding...
                </>
              ) : (
                <>
                  <i className="fas fa-plus" style={{ marginRight: '8px' }} />
                  Add Alias
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Aliases List */}
      <div className="card" style={{ 
        backgroundColor: bgCol,
        border: `1px solid ${fontCol}22`
      }}>
        <div className="card-header" style={{ 
          backgroundColor: bgCol,
          color: fontCol,
          borderBottom: `1px solid ${fontCol}22`
        }}>
          <i className="fas fa-list" style={{ marginRight: '8px' }} />
          Your Aliases ({aliases.length})
        </div>
        <div className="card-body">
          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px' }}>
              <i className="fas fa-spinner fa-spin fa-2x" />
              <div style={{ marginTop: '16px' }}>Loading aliases...</div>
            </div>
          ) : aliases.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', opacity: 0.7 }}>
              <i className="fas fa-inbox" style={{ fontSize: '48px', marginBottom: '16px' }} />
              <div>No aliases added yet. Add your first alias above.</div>
            </div>
          ) : (
            <div className="aliases-list">
              {aliases.map((alias) => (
                <div
                  key={alias.id}
                  className="alias-item"
                  style={{
                    padding: '16px',
                    border: `1px solid ${fontCol}22`,
                    borderRadius: '8px',
                    marginBottom: '12px',
                    backgroundColor: bgCol
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                        <strong style={{ fontSize: '16px' }}>{alias.email}</strong>
                        {alias.status === 'verified' || alias.verified ? (
                          <span className="badge badge-success" style={{
                            backgroundColor: 'rgba(0, 200, 117, 0.1)',
                            color: '#00c875',
                            padding: '4px 8px',
                            borderRadius: '4px',
                            fontSize: '12px'
                          }}>
                            <i className="fas fa-check-circle" style={{ marginRight: '4px' }} />
                            Verified
                          </span>
                        ) : (
                          <span className="badge badge-warning" style={{
                            backgroundColor: 'rgba(255, 167, 38, 0.1)',
                            color: '#ffa726',
                            padding: '4px 8px',
                            borderRadius: '4px',
                            fontSize: '12px'
                          }}>
                            <i className="fas fa-clock" style={{ marginRight: '4px' }} />
                            Pending Verification
                          </span>
                        )}
                      </div>
                      {alias.displayName && (
                        <div style={{ fontSize: '14px', opacity: 0.7, marginBottom: '4px' }}>
                          Display: {alias.displayName}
                        </div>
                      )}
                      {(alias.status === 'pending' || !alias.verified) && (
                        <div style={{ fontSize: '12px', opacity: 0.6, marginTop: '8px' }}>
                          <i className="fas fa-info-circle" style={{ marginRight: '4px' }} />
                          Check your email for a 6-digit verification code
                        </div>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      {(alias.status === 'pending' || !alias.verified) && (
                        <>
                          <button
                            onClick={() => handleResendVerification(alias.id)}
                            className="btn btn-sm btn-outline-primary"
                            disabled={resending === alias.id}
                            style={{
                              padding: '6px 12px',
                              fontSize: '12px',
                              borderRadius: '4px',
                              border: '1px solid #0073ea',
                              backgroundColor: 'transparent',
                              color: '#0073ea',
                              cursor: resending === alias.id ? 'not-allowed' : 'pointer',
                              opacity: resending === alias.id ? 0.6 : 1
                            }}
                          >
                            {resending === alias.id ? (
                              <>
                                <i className="fas fa-spinner fa-spin" style={{ marginRight: '4px' }} />
                                Sending...
                              </>
                            ) : (
                              <>
                                <i className="fas fa-paper-plane" style={{ marginRight: '4px' }} />
                                Re-send Code
                              </>
                            )}
                          </button>
                          <button
                            onClick={() => handleVerifyAlias(alias.id)}
                            className="btn btn-sm btn-outline-success"
                            style={{
                              padding: '6px 12px',
                              fontSize: '12px',
                              borderRadius: '4px',
                              border: '1px solid #00c875',
                              backgroundColor: 'transparent',
                              color: '#00c875',
                              cursor: 'pointer'
                            }}
                          >
                            <i className="fas fa-check" style={{ marginRight: '4px' }} />
                            Verify
                          </button>
                        </>
                      )}
                      <button
                        onClick={() => handleDeleteAlias(alias.id)}
                        className="btn btn-sm btn-outline-danger"
                        style={{
                          padding: '6px 12px',
                          fontSize: '12px',
                          borderRadius: '4px'
                        }}
                      >
                        <i className="fas fa-trash" style={{ marginRight: '4px' }} />
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Verification Modal */}
      {verifyingAlias && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: bgCol,
            border: `1px solid ${fontCol}22`,
            borderRadius: '8px',
            padding: '24px',
            minWidth: '400px',
            maxWidth: '500px',
            color: fontCol
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '20px'
            }}>
              <h3 style={{ margin: 0, fontSize: '18px' }}>Verify Alias</h3>
              <button
                onClick={handleCloseVerificationModal}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: fontCol,
                  cursor: 'pointer',
                  fontSize: '20px',
                  opacity: 0.7
                }}
              >
                ×
              </button>
            </div>

            {error && (
              <div style={{
                backgroundColor: 'rgba(226, 68, 92, 0.1)',
                borderColor: '#e2445c',
                color: fontCol,
                padding: '12px',
                borderRadius: '4px',
                marginBottom: '16px',
                border: '1px solid #e2445c'
              }}>
                <i className="fas fa-exclamation-circle" style={{ marginRight: '8px' }} />
                {error}
              </div>
            )}

            {success && (
              <div style={{
                backgroundColor: 'rgba(0, 200, 117, 0.1)',
                borderColor: '#00c875',
                color: fontCol,
                padding: '12px',
                borderRadius: '4px',
                marginBottom: '16px',
                border: '1px solid #00c875'
              }}>
                <i className="fas fa-check-circle" style={{ marginRight: '8px' }} />
                {success}
              </div>
            )}

            <form onSubmit={handleSubmitVerification}>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600' }}>
                  Enter 6-digit verification code
                </label>
                <input
                  type="text"
                  value={verificationCode}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, '').slice(0, 6);
                    setVerificationCode(value);
                  }}
                  placeholder="123456"
                  maxLength={6}
                  required
                  style={{
                    width: '100%',
                    padding: '10px',
                    borderRadius: '4px',
                    border: `1px solid ${fontCol}33`,
                    backgroundColor: bgCol,
                    color: fontCol,
                    fontSize: '18px',
                    letterSpacing: '4px',
                    textAlign: 'center'
                  }}
                  autoFocus
                />
                <small style={{ display: 'block', marginTop: '8px', opacity: 0.7, fontSize: '12px' }}>
                  Check your email for the verification code sent to the alias address
                </small>
              </div>

              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={handleCloseVerificationModal}
                  style={{
                    padding: '10px 20px',
                    borderRadius: '4px',
                    border: `1px solid ${fontCol}33`,
                    backgroundColor: 'transparent',
                    color: fontCol,
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={verifying || verificationCode.length !== 6}
                  style={{
                    padding: '10px 20px',
                    borderRadius: '4px',
                    border: 'none',
                    backgroundColor: '#0073ea',
                    color: 'white',
                    cursor: (verifying || verificationCode.length !== 6) ? 'not-allowed' : 'pointer',
                    opacity: (verifying || verificationCode.length !== 6) ? 0.6 : 1
                  }}
                >
                  {verifying ? (
                    <>
                      <i className="fas fa-spinner fa-spin" style={{ marginRight: '8px' }} />
                      Verifying...
                    </>
                  ) : (
                    'Verify'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AliasManager;

