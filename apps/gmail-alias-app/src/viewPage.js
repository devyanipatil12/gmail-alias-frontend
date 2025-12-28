import React from 'react';
import './App.css';

const ViewPage = ({ fontCol, bgCol }) => {
  return (
    <div style={{ 
      backgroundColor: bgCol, 
      color: fontCol,
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '40px'
    }}>
      <div style={{ textAlign: 'center', maxWidth: '500px' }}>
        <i 
          className="fas fa-eye-slash" 
          style={{ 
            fontSize: '64px', 
            color: fontCol,
            opacity: 0.5,
            marginBottom: '24px'
          }} 
        />
        
        <h2 style={{ 
          fontSize: '24px', 
          fontWeight: 'bold', 
          marginBottom: '16px',
          color: fontCol
        }}>
          Viewer Access Only
        </h2>
        
        <p style={{ 
          fontSize: '16px',
          color: fontCol,
          opacity: 0.8,
          lineHeight: '1.6',
          marginBottom: '24px'
        }}>
          As a viewer, you cannot configure or manage the Gmail alias email automation.
          Please contact a board admin or owner to set up the integration.
        </p>

        <div style={{
          padding: '16px',
          backgroundColor: 'rgba(0, 115, 234, 0.1)',
          borderRadius: '8px',
          fontSize: '14px',
          color: fontCol
        }}>
          <i className="fas fa-info-circle" style={{ marginRight: '8px' }} />
          You can view configured recipes and email automation settings once configured by an admin.
        </div>
      </div>
    </div>
  );
};

export default ViewPage;

