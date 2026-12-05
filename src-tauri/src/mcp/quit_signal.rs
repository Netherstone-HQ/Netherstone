//! Lets the Windows installer ask running MCP servers to quit before it
//! replaces the app. An AI app that runs as administrator starts its server
//! as administrator too, and the installer isn't allowed to close that one,
//! but the server can quit itself. The installer side is in
//! installer/windows/hooks.nsh: keep the event's name in step with it.

use windows::Win32::Foundation::{CloseHandle, HLOCAL, LocalFree, WAIT_OBJECT_0};
use windows::Win32::Security::Authorization::{
    ConvertStringSecurityDescriptorToSecurityDescriptorW, SDDL_REVISION_1,
};
use windows::Win32::Security::{PSECURITY_DESCRIPTOR, SECURITY_ATTRIBUTES};
use windows::Win32::System::Threading::{
    CREATE_EVENT_MANUAL_RESET, CreateEventExW, EVENT_MODIFY_STATE, INFINITE,
    SYNCHRONIZATION_SYNCHRONIZE, WaitForSingleObject,
};
use windows::core::{PCWSTR, w};

const EVENT_NAME: PCWSTR = w!("Local\\Netherstone.QuitMcpServers");
/// Signed-in users may wait on and set the event, and the medium label lets
/// an installer that isn't elevated set one an elevated server made.
const EVENT_SECURITY: PCWSTR = w!("D:(A;;0x00100002;;;AU)S:(ML;;NW;;;ME)");

/// Quits the process once the installer sets the event.
pub fn quit_when_asked() {
    std::thread::spawn(|| {
        if let Err(error) = wait_for_signal() {
            eprintln!("[Netherstone] The installer can't ask this MCP server to quit: {error}");
        }
    });
}

fn wait_for_signal() -> windows::core::Result<()> {
    let mut descriptor = PSECURITY_DESCRIPTOR::default();
    unsafe {
        ConvertStringSecurityDescriptorToSecurityDescriptorW(
            EVENT_SECURITY,
            SDDL_REVISION_1,
            &mut descriptor,
            None,
        )?;
    }
    let attributes = SECURITY_ATTRIBUTES {
        nLength: size_of::<SECURITY_ATTRIBUTES>() as u32,
        lpSecurityDescriptor: descriptor.0,
        bInheritHandle: false.into(),
    };
    // Opens the event when another server made it already.
    let event = unsafe {
        CreateEventExW(
            Some(&attributes),
            EVENT_NAME,
            CREATE_EVENT_MANUAL_RESET,
            (SYNCHRONIZATION_SYNCHRONIZE | EVENT_MODIFY_STATE).0,
        )
    };
    unsafe {
        let _ = LocalFree(Some(HLOCAL(descriptor.0)));
    }
    let event = event?;
    let signalled = unsafe { WaitForSingleObject(event, INFINITE) } == WAIT_OBJECT_0;
    unsafe {
        let _ = CloseHandle(event);
    }
    if signalled {
        std::process::exit(0);
    }
    Ok(())
}
