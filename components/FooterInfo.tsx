"use client";

import InfoIcon from "@mui/icons-material/Info";
import {
  Button,
  Link,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  useDisclosure,
} from "@heroui/react";

export default function FooterInfo() {
  const { isOpen, onOpen, onClose } = useDisclosure();

  return (
    <>
      <button
        aria-label="Usage and data policy"
        className="fixed bottom-10 left-10 opacity-50 hover:opacity-80 invisible sm:visible"
        type="button"
        onClick={onOpen}
      >
        <InfoIcon />
      </button>
      <Modal backdrop="blur" isOpen={isOpen} onClose={onClose}>
        <ModalContent>
          <ModalHeader>Usage & Data Policy</ModalHeader>
          <ModalBody className="gap-6 text-center">
            <p>
              The Course Planner is a student-run service, and displays classes
              from the Tri-College course database. We recommend confirming your
              schedule with the official course listings just in case. If there
              are any issues,{" "}
              <Link
                isExternal
                className="text-[#f46523]"
                href="mailto:staff@sccs.swarthmore.edu"
                title="SCCS Staff Email"
              >
                email us.
              </Link>
            </p>
            <p>
              <Link
                isExternal
                className="underline"
                href="https://www.sccs.swarthmore.edu/docs/policy"
                title="SCCS Usage & Data Policy"
              >
                Usage & Data Policy
              </Link>
            </p>
            <p className="text-sm">
              © {new Date().getFullYear()} Swarthmore College Computer Society |
              v{process.env.NEXT_PUBLIC_APP_VERSION}
            </p>
          </ModalBody>
          <ModalFooter>
            <Button color="danger" variant="light" onPress={onClose}>
              Close
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </>
  );
}
